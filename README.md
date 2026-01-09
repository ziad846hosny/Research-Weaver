# Welcome to your Lovable project


## 📌 Important Note About Dependencies

To keep the repository lightweight, large generated directories such as:

- `node_modules/`
- `venv/`
- `.env`

are **not included** in this repository.

You must install dependencies locally before running the project.

---

## 🛠 Prerequisites

Make sure you have the following installed:

- **Node.js** (includes npm)  
  👉 Recommended: install via [nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- **Python 3.12**
- **Git**

Verify installations:

```sh
node --version
npm --version
python --version
```
## 🚀 How Can I Edit This Code?
* There are several ways to edit and run this application.

* 💻 Use Your Preferred IDE (Local Development)
Clone the repository and set up both Python and Node.js environments.

1️⃣ Clone the repository
```sh
Copy code
git clone https://github.com/ziad846hosny/research-weaver
cd <Reseatch Weaver>
```
# 🐍 Python Virtual Environment Setup
2️⃣ Create a virtual environment
```sh
python -m venv venv
3️⃣ Activate the virtual environment
```
Windows

```sh
Copy code
venv\Scripts\activate
```
macOS / Linux

```sh
Copy code
source venv/bin/activate
```
4️⃣ Install Python dependencies
```sh
pip install -qU langchain langchain_openai langchain_community langgraph git+https://github.com/toon-format/toon-python.git langchain-tavily langgraph-checkpoint-sqlite
```

📦 Node.js / npm Setup
5️⃣ Install Node dependencies
```sh
Copy code
npm install
```
This will recreate the node_modules/ folder locally.

▶️ Run the Development Server
```sh
Copy code
npm run dev
```
You’ll get auto-reloading and an instant preview.

## ✏️ Edit Files Directly in GitHub
Navigate to the file you want to edit

Click the ✏️ Edit button

Commit your changes

## ☁️ Use GitHub Codespaces
Open the repository main page

Click Code → Codespaces → New codespace

Edit, commit, and push directly from the browser

## 🧰 Technologies Used
This project is built with:

Vite

TypeScript

React

shadcn/ui

Tailwind CSS

## ✅ Best Practices
❌ Do not commit node_modules/

❌ Do not commit venv/ or .env

✅ Always run npm install after cloning

✅ Use virtual environments for Python