"""
Flask Backend for AI Research Generator
Run with: python app.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from langchain_openai import ChatOpenAI
from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.prompts import PromptTemplate
from langchain_tavily import TavilySearch
from pydantic import BaseModel, Field
from typing import List, TypedDict, Literal, Optional, Dict, Any
from toon_format import encode
from time import sleep
import sqlite3
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, StateGraph
import threading
from datetime import datetime
from dotenv import dotenv_values


# Initialize Flask app
app = Flask(__name__)
CORS(app)  

# Setting Credentials
config = dotenv_values(".env")

VITE_GROQ_MODEL=config.get("VITE_GROQ_MODEL")
VITE_GROQ_BASE_URL=config.get("VITE_GROQ_BASE_URL")
VITE_GROQ_API_KEY=config.get("VITE_GROQ_API_KEY")

VITE_CLARIFAI_MODEL=config.get("VITE_CLARIFAI_MODEL")
VITE_CLARIFAI_BASE_URL=config.get("VITE_CLARIFAI_BASE_URL")
VITE_CLARIFAI_API_KEY=config.get("VITE_CLARIFAI_API_KEY")

VITE_CEREBRAS_MODEL=config.get("VITE_CEREBRAS_MODEL")
VITE_CEREBRAS_BASE_URL=config.get("VITE_CEREBRAS_BASE_URL")
VITE_CEREBRAS_API_KEY=config.get("VITE_CEREBRAS_API_KEY")

VITE_TAVILY_API_KEY=config.get("VITE_TAVILY_API_KEY")


# ============================================================================
# LLM CONFIGURATIONS
# ============================================================================

groq_llm = ChatOpenAI(
    model=VITE_GROQ_MODEL,
    temperature=0.0,
    base_url=VITE_GROQ_BASE_URL,
    api_key=VITE_GROQ_API_KEY,
)

clar_llm = ChatOpenAI(
    model=VITE_CLARIFAI_MODEL,
    temperature=0.0,
    base_url=VITE_CLARIFAI_BASE_URL,
    api_key=VITE_CLARIFAI_API_KEY,
)

cere_llm = ChatOpenAI(
    model=VITE_CEREBRAS_MODEL,
    temperature=0.0,
    base_url=VITE_CEREBRAS_BASE_URL,
    api_key=VITE_CEREBRAS_API_KEY,
)

# ============================================================================
# DATABASE SETUP
# ============================================================================

sqlite_conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
memory = SqliteSaver(sqlite_conn)


def init_db():
    """Initialize the database tables"""
    conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS researches (
            thread_id INTEGER PRIMARY KEY,
            topic TEXT NOT NULL,
            content TEXT NOT NULL,
            status TEXT DEFAULT 'completed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


init_db()


# ============================================================================
# PYDANTIC MODELS
# ============================================================================

class Plan(BaseModel):
    queries: List[str] = Field(description="List of queries for a web search.")


class Paragraph(BaseModel):
    para: str = Field(description="As many paragraphs as you see fit.")


class Verifier(BaseModel):
    source_id: str = Field(
        description="Unique identifier for this source. keep going with this format: src1, scr2, ...")
    link: str = Field(description="URL or document path")
    title: str = Field(description="Source title")
    content: str = Field(description="Full content text")
    main_factual_claims: List[str] = Field(description="List of 3-5 key factual claims from this source")
    source_credibility: Literal['high', 'mid', 'low'] = Field(description="Credibility of the source itself")
    source_type: Literal['academic', 'news', 'government', 'blog', 'document'] = Field(description="Type of source")
    contradicts: Optional[List[Dict[str, Any]]] = Field(description="List of contradictions with other sources",
                                                        default=None)


class VerificationResult(BaseModel):
    sources: List[Verifier]


class Body(BaseModel):
    paragraph: str = Field(description="2-3 paragraphs about the topic from the given resources.")


class Summary(BaseModel):
    summary: str = Field(description="Summary of the given paragraph(s).")


# ============================================================================
# PARSERS AND CHAINS
# ============================================================================

plan_parser = PydanticOutputParser(pydantic_object=Plan)
para_parser = PydanticOutputParser(pydantic_object=Paragraph)
verifier_parser = PydanticOutputParser(pydantic_object=VerificationResult)
body_parser = PydanticOutputParser(pydantic_object=Body)
summary_parser = PydanticOutputParser(pydantic_object=Summary)

# Plan Chain
prompt = PromptTemplate.from_template(
    """Break this research query into several other queries for a detailed web search,
    generate no more than 20 queries, make sure that you include all the vital aspects 
    of the research topic of the main query.

    User Query: {input}

    Your output MUST follow the following schema:
    {plan_parser}""",
    partial_variables={"plan_parser": plan_parser.get_format_instructions()}
)
plan_chain = {"input": lambda x: x["input"]} | prompt | clar_llm | plan_parser

# Introduction Chain
intro_prompt = PromptTemplate.from_template(
    """Write a concise, professional introduction for a research article on {topic}. 
    It should briefly explain the background, Research Question/Hypothesis,
    highlight why the topic matters, Objectives and significance of the research.
    Use a formal academic tone.

    Use these subtopics to help formulate the introduction: {subtopics}

    Follow this output format: {para_parser}""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
intro_chain = {"topic": lambda x: x["topic"],
               "subtopics": lambda x: x["subtopics"]} | intro_prompt | clar_llm | para_parser

# Abstract Chain
abstract_prompt = PromptTemplate.from_template(
    """generate a 3-4 paragraphs summarizing entire paper (Abstract part of the research)
    from the following topics: {topics}

    Follow this output format: {para_parser}""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
abstract_chain = {"topics": lambda x: x["topics"]} | abstract_prompt | clar_llm | para_parser

# Tavily Search
tavily = TavilySearch(max_result=1, tavily_api_key=VITE_TAVILY_API_KEY)

# Verifier Chain
verifier_prompt = PromptTemplate.from_template(
    """You are a fact-checker. Analyze these sources:

    {search_results}

    Tasks:
    1. Extract the main factual claims from each
    2. Rate each source's credibility (high/medium/low)
    3. Deposition each source as one of the following ['academic', 'news', 'government', 'blog', 'document']
    4. Flag and list all contradictions for each source (if exists any).

    Ignore any weird text formats/images that are present in the data I sent

    I need you to return the output in this format: {verifier_parser}""",
    partial_variables={"verifier_parser": verifier_parser.get_format_instructions()}
)
verifier_chain = {"search_results": lambda x: x["search_results"]} | verifier_prompt | clar_llm | verifier_parser

# Body Chain
body_prompt = PromptTemplate.from_template(
    """
You are a research report writer tasked with synthesizing information from multiple verified sources into a cohesive, well-written section.

## Your Task
Write 2-3 comprehensive paragraphs about the topic: "{topic}"

## Source Material
You have access to the following verified claims and sources:

{content}

## Writing Guidelines

1. **Synthesis Over Summary**
   - Combine related information from multiple sources
   - Don't just list facts - create a narrative flow
   - Show relationships between different findings

2. **Citation Rules**
   - Use inline citations in the format [src1]
   - When multiple sources support the same point, cite all: [src1][src3][src5]
   - Place citations immediately after the relevant statement
   - Every factual claim MUST have a citationf

3. **Structure**
   - Start with a topic sentence introducing the main point
   - Present evidence from sources in logical order
   - End with implications or connections to broader themes
   - Use transition words between ideas (however, additionally, furthermore, etc.)

4. **Tone**
   - Academic but accessible
   - Objective and evidence-based
   - No personal opinions or speculation
   - Present contradictions honestly if they exist

5. **Content Prioritization**
   - Prioritize high-credibility sources
   - Focus on claims supported by multiple sources
   - Note when only one source makes a claim
   - Flag any disagreements between sources

6. **Statistical Insights**
   - Highlight key statistics and quantitative findings
   - Create tables using markdown formats (when necessary) that actually tells the reader some statistical info 
   - Don't use vague statistical statements, make them rich
   
## Output Format

Return your response as a JSON object matching this structure:
{para_parser}

Remember: Every factual statement needs a citation. If sources disagree, acknowledge it explicitly.

""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
body_chain = {"topic": lambda x: x["topic"], "content": lambda x: x["content"]} | body_prompt | cere_llm | para_parser

# Methodology Chain
meth_prompt = PromptTemplate.from_template(
    """Analyze this summarized research body and write a Methodology section that includes:

Research Design - Describe this as a systematic literature review
Data Collection - What sources/databases were used? What time period? 
    What keywords? Be specific based on the citations you see.
Analysis Methods - How were findings synthesized? Thematic? Quantitative?
Limitations - What gaps do you see in coverage? What biases might exist?

Be honest and specific. Reference actual characteristics of the body text.

Body:
{summary}

Follow this ouput format:
{para_parser}
""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
meth_chain = {"summary": lambda x: x["summary"]} | meth_prompt | cere_llm | para_parser

# Discussion Chain
disc_prompt = PromptTemplate.from_template(
    """Write a Discussion section that SYNTHESIZES findings across all body sections:

1 Interpretation - What are the main patterns? What's most significant?
2 Comparison - Where do findings converge? Where do they contradict?
3 Implications - For policy? For farmers? For researchers?

DO NOT just summarize each section. Find connections, patterns, and insights 
that emerge when considering all findings together.

Compare specific quantitative findings (e.g., wheat -6% vs maize -7.4%).
Note regional differences (e.g., SSA vulnerability vs US Midwest).
Identify research gaps across all topics.

Body:
{summary}

Follow this ouput format:
{para_parser}""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
disc_chain = {"summary": lambda x: x["summary"]} | disc_prompt | cere_llm | para_parser

# Limitations Chain
lim_prompt = PromptTemplate.from_template(
    """Write an honest Limitations section based on what you observe in this body, for example:

- What time periods are covered?
- What types of sources were used?
- What topics are missing or underdeveloped?
- What methodological constraints exist?

Be specific and self-critical. This adds credibility.

Ignore all weird citations and symbols like:
- [source_1]
- [1]
- [src1]
- [S1]
- “#1#2#1#2”

DON'T mention anything about the citations

Body:
{summary}

Follow this ouput format:
{para_parser}
""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
lim_chain = {"summary": lambda x: x["summary"]} | lim_prompt | cere_llm | para_parser

# Conclusion Chain
conc_prompt = PromptTemplate.from_template(
    """Write a concise academic conclusion for a research paper on {topic}. 
Summarize the key findings at a high level (without introducing new data), 
highlight their implications for policy or practice, and end with the broader 
significance of the study. Use a formal scholarly tone and past tense.

Follow this output format:
{para_parser}
""",
    partial_variables={"para_parser": para_parser.get_format_instructions()}
)
conc_chain = {"topic": lambda x: x["topic"]} | conc_prompt | cere_llm | para_parser

# Summary Chain
summary_prompt = PromptTemplate.from_template(
    """You are a research summarization expert. Your task is to provide a comprehensive summary of the following research paragraph.

Your summary MUST include:
1. All main points and key findings
2. All statistics, numbers, percentages, and quantitative data mentioned
3. All sources, databases, datasets, or references cited
4. All time periods, dates, years, or temporal information
5. All methodologies or approaches mentioned

Requirements:
- Do NOT omit any numerical data or statistics
- Do NOT skip any cited sources or database names
- Do NOT leave out time periods or dates
- Maintain accuracy - do not paraphrase numbers or change values
- Keep the summary concise but comprehensive
- Use clear, professional language
- If specific terminology or technical terms are used, preserve them
- Ignore any pictures and weird formats

Paragraph to summarize:
{body}

Don't provide any code, just provide the output STRICTLY in this format:
{summary_parser}
""",
    partial_variables={"summary_parser": summary_parser.get_format_instructions()}
)
summary_chain = {"body": lambda x: x["body"]} | summary_prompt | groq_llm | summary_parser


# ============================================================================
# LANGGRAPH STATE AND NODES
# ============================================================================

class AppState(TypedDict):
    topic: str
    queries: List[str]
    intro: str
    abstraction: str
    search_results: Dict[str, List[Dict[str, str]]]
    body: Dict[str, str]
    summarized_body: str
    meth: str
    disc: str
    lim: str
    conc: str
    final_markdown: str


def Query_formulation(state: AppState) -> AppState:
    print("Forming Search Queries...")
    q = plan_chain.invoke({"input": state["topic"]})
    return {"queries": q.queries}


def Introduction(state: AppState) -> AppState:
    print("Generating Introduction...")
    introduction = intro_chain.invoke({"topic": state["topic"], "subtopics": state["queries"]})
    return {"intro": introduction.para}


def Abstraction(state: AppState) -> AppState:
    print("Generating Abstraction...")
    abstraction = abstract_chain.invoke({"topics": state["queries"]})
    return {"abstraction": abstraction.para}


def Search(state: AppState) -> AppState:
    print("Searching...")
    search_results = {}
    for query in state["queries"]:
        search_results[query] = tavily.invoke(query)['results']
    print("Searching Completed :)")
    return {"search_results": search_results}


def Body(state: AppState) -> AppState:
    print("Body Generation Started...")
    body_dict = {}

    for i, title in enumerate(state["queries"]):
        print(f"{i + 1}/{len(state['queries'])}")
        try:
            verified_results = verifier_chain.invoke({"search_results": encode(state["search_results"][title])})
            body = body_chain.invoke({"topic": title, "content": verified_results.sources})
            body_dict[title] = body.para
        except Exception as e:
            print(f"Failed to generate body for '{title}': {e}")
            continue

        print("Waiting 70 seconds")
        sleep(70)

    print("Body is Completed :)")
    return {"body": body_dict}


def Summarization(state: AppState) -> AppState:
    summaries = []
    print("Summarizing...")

    for i, (query, body) in enumerate(state["body"].items()):
        print(f"{i + 1}/{len(state['body'])} - {query}")
        try:
            summary = summary_chain.invoke({"body": body})
            summaries.append(summary.summary)
        except Exception as e:
            print(f"Skipped {query} due to an error: {e}")
        sleep(70)

    summary = "\n\n".join(summaries)
    return {"summarized_body": summary}


def Rest_of_body(state: AppState) -> AppState:
    print("Generating the rest of the Research...")
    summary = state["summarized_body"]
    sleep(70)
    meth = meth_chain.invoke({"summary": summary}).para
    sleep(70)
    disc = disc_chain.invoke({"summary": summary}).para
    sleep(70)
    lim = lim_chain.invoke({"summary": summary}).para
    sleep(70)
    conc = conc_chain.invoke({"topic": state["topic"]}).para
    return {"meth": meth, "disc": disc, "lim": lim, "conc": conc}


def Generate(state: AppState) -> AppState:
    markdown_content = f"# {state['topic'].capitalize()}\n\n"
    markdown_content += "## Introduction\n\n" + state["intro"] + "\n\n"
    markdown_content += "## Abstraction\n\n" + state["abstraction"] + "\n\n"
    markdown_content += "## Body\n\n"

    for subtitle in state["queries"]:
        if subtitle in state["body"]:
            markdown_content += f"### {subtitle.capitalize()}\n\n" + state["body"][subtitle] + "\n\n"

    markdown_content += "## Methodology\n\n" + state["meth"] + "\n\n"
    markdown_content += "## Discussion\n\n" + state["disc"] + "\n\n"
    markdown_content += "## Limitations\n\n" + state["lim"] + "\n\n"
    markdown_content += "## Conclusion\n\n" + state["conc"] + "\n\n"
    markdown_content += "## Citations\n\n"

    search_results = state["search_results"]
    for subtitle in state["queries"]:
        if subtitle not in state["body"]:
            continue
        markdown_content += f"### {subtitle.capitalize()}\n\n"
        if subtitle in search_results:
            for i, result in enumerate(search_results[subtitle]):
                try:
                    markdown_content += f"- src{i + 1}: {result['url']}\n"
                except KeyError:
                    continue
        markdown_content += "\n"

    return {"final_markdown": markdown_content}


# Build Graph
graph = StateGraph(AppState)
graph.add_node("Query_formulation", Query_formulation)
graph.add_node("Introduction", Introduction)
graph.add_node("Abstraction", Abstraction)
graph.add_node("Search", Search)
graph.add_node("Body", Body)
graph.add_node("Summarization", Summarization)
graph.add_node("Rest_of_body", Rest_of_body)
graph.add_node("Generate", Generate)

graph.set_entry_point("Query_formulation")
graph.add_edge("Query_formulation", "Introduction")
graph.add_edge("Introduction", "Abstraction")
graph.add_edge("Abstraction", "Search")
graph.add_edge("Search", "Body")
graph.add_edge("Body", "Summarization")
graph.add_edge("Summarization", "Rest_of_body")
graph.add_edge("Rest_of_body", "Generate")
graph.add_edge("Generate", END)

compiled_app = graph.compile(checkpointer=memory)


# ============================================================================
# DATABASE FUNCTIONS
# ============================================================================

def save_research_to_db(thread_id: int, topic: str, full_markdown: str, status: str = "completed"):
    """Save the final research output to SQLite"""
    conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT OR REPLACE INTO researches (thread_id, topic, content, status)
        VALUES (?, ?, ?, ?)
    """, (thread_id, topic, full_markdown, status))

    conn.commit()
    conn.close()


def get_all_researches():
    """Retrieve all past researches"""
    conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT thread_id, topic, created_at, status
        FROM researches 
        ORDER BY created_at DESC
    """)

    results = cursor.fetchall()
    conn.close()

    return [
        {"thread_id": r[0], "topic": r[1], "created_at": r[2], "status": r[3]}
        for r in results
    ]


def get_research_by_thread(thread_id: int):
    """Retrieve specific research by thread_id"""
    conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT topic, content, created_at, status
        FROM researches 
        WHERE thread_id = ?
    """, (thread_id,))

    result = cursor.fetchone()
    conn.close()

    if result:
        return {"topic": result[0], "content": result[1], "created_at": result[2], "status": result[3]}
    return None


def get_next_thread_id():
    """Get the next available thread_id"""
    conn = sqlite3.connect("checkpt.sqlite", check_same_thread=False)
    cursor = conn.cursor()

    cursor.execute("SELECT MAX(thread_id) FROM researches")
    result = cursor.fetchone()
    conn.close()

    return (result[0] or 0) + 1


# ============================================================================
# FLASK ROUTES
# ============================================================================

@app.route('/api/researches', methods=['GET'])
def get_researches():
    """Get all researches"""
    try:
        researches = get_all_researches()
        return jsonify(researches), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/research/<int:thread_id>', methods=['GET'])
def get_research(thread_id):
    """Get specific research by thread_id"""
    try:
        research = get_research_by_thread(thread_id)
        if research:
            return jsonify(research), 200
        return jsonify({"error": "Research not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/research/<int:thread_id>', methods=['PUT'])
def update_research(thread_id):
    """Update research content"""
    try:
        data = request.json
        content = data.get('content')

        if not content:
            return jsonify({"error": "Content is required"}), 400

        research = get_research_by_thread(thread_id)
        if not research:
            return jsonify({"error": "Research not found"}), 404

        save_research_to_db(thread_id, research['topic'], content)
        return jsonify({"success": True, "thread_id": thread_id}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


def generate_research_background(topic: str, thread_id: int):
    """Background task to generate research"""
    try:
        print(f"Starting research generation for: {topic}")

        # Mark as generating
        save_research_to_db(thread_id, topic, "", status="generating")

        config = {"configurable": {"thread_id": thread_id}}

        result = compiled_app.invoke({
            "topic": topic,
            "queries": [],
            "intro": "",
            "abstraction": "",
            "search_results": {},
            "body": {},
            "summarized_body": "",
            "meth": "",
            "disc": "",
            "lim": "",
            "conc": "",
            "final_markdown": ""
        }, config=config)

        if "final_markdown" in result:
            save_research_to_db(thread_id, result["topic"], result["final_markdown"], status="completed")
            print(f"Research saved successfully with thread_id: {thread_id}")
        else:
            save_research_to_db(thread_id, topic, "Error: Generation failed", status="failed")
    except Exception as e:
        print(f"Error generating research: {e}")
        save_research_to_db(thread_id, topic, f"Error: {str(e)}", status="failed")


@app.route('/api/research/generate', methods=['POST'])
def generate_research():
    """Start research generation (async)"""
    try:
        data = request.json
        topic = data.get('topic')

        if not topic:
            return jsonify({"error": "Topic is required"}), 400

        thread_id = get_next_thread_id()

        # Start generation in background thread
        thread = threading.Thread(target=generate_research_background, args=(topic, thread_id))
        thread.daemon = True
        thread.start()

        return jsonify({
            "success": True,
            "thread_id": thread_id,
            "message": "Research generation started",
            "status": "generating"
        }), 202
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy"}), 200


# ============================================================================
# RUN APPLICATION
# ============================================================================

if __name__ == '__main__':
    print("🚀 Research Generator Backend Starting...")
    print("📊 API Endpoints:")
    print("   GET  /api/researches - Get all researches")
    print("   GET  /api/research/<thread_id> - Get specific research")
    print("   PUT  /api/research/<thread_id> - Update research")
    print("   POST /api/research/generate - Generate new research")
    print("   GET  /health - Health check")
    print("\n🔥 Server running on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
