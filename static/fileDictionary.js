(function (global) {
  "use strict";

  // Plain-English explanations for common root-level files and folders.
  // Keys are lowercase; "startHere" items are highlighted and sorted first in the UI.
  const DICTIONARY = {
    "readme.md": {
      explanation:
        "The front door of the project. It usually explains what the repo does, how to install and run it, and where to look next. Almost always the best place to start.",
      startHere: true,
    },
    "contributing.md": {
      explanation:
        "Explains how to contribute: coding style, how to run checks or tests, and how to open a pull request. Read this before making changes.",
      startHere: true,
    },
    "license": {
      explanation:
        "The legal terms for using, sharing, and changing the code. It tells you what you are allowed to do with the project.",
      startHere: false,
    },
    "code_of_conduct.md": {
      explanation:
        "Rules for how people in the project should treat each other. It helps keep the community welcoming and safe.",
      startHere: false,
    },
    "security.md": {
      explanation:
        "Explains how to report security problems privately instead of opening a public issue.",
      startHere: false,
    },
    "changelog.md": {
      explanation:
        "A running list of what changed in each release. Useful for spotting recent features, fixes, and breaking changes.",
      startHere: false,
    },
    ".gitignore": {
      explanation:
        "Tells Git which files and folders not to track, such as build output, editor settings, and secret files.",
      startHere: false,
    },
    ".gitattributes": {
      explanation:
        "Tells Git how to handle certain files, such as line endings, binary files, or how diffs and language stats are shown.",
      startHere: false,
    },
    ".editorconfig": {
      explanation:
        "Helps editors keep consistent spacing, indentation, and line endings across different tools and teammates.",
      startHere: false,
    },
    ".env.example": {
      explanation:
        "A safe template for the environment variables the app needs. Copy it to .env and fill in your own values; never commit real secrets.",
      startHere: false,
    },
    ".env": {
      explanation:
        "Local environment variables and secrets for your machine. It should usually stay out of Git and should never be shared publicly.",
      startHere: false,
    },
    ".github": {
      explanation:
        "GitHub-specific automation and templates, such as issue templates, pull request templates, and CI workflows inside .github/workflows.",
      startHere: false,
    },
    ".vscode": {
      explanation:
        "Shared Visual Studio Code settings and recommended extensions for this project. Editor-specific and optional for understanding the code.",
      startHere: false,
    },
    "src": {
      explanation:
        "The main source code of the project. Open it and look for a file whose name matches the feature you want to understand.",
      startHere: true,
    },
    "lib": {
      explanation:
        "Library code meant to be reused by other parts of the project or published as a package.",
      startHere: false,
    },
    "app": {
      explanation:
        "The main application code, often the web app, server, or primary user-facing part of the project.",
      startHere: true,
    },
    "docs": {
      explanation:
        "Extra documentation such as guides, tutorials, diagrams, and API references. Great for learning concepts beyond the README.",
      startHere: true,
    },
    "tests": {
      explanation:
        "Automated tests that check whether the code works. Reading tests can show you how features are expected to behave.",
      startHere: false,
    },
    "examples": {
      explanation:
        "Small, runnable examples showing how to use the project. Often the fastest way to see it in action.",
      startHere: true,
    },
    "scripts": {
      explanation:
        "Helper scripts for common tasks such as setting up, building, testing, or deploying the project.",
      startHere: false,
    },
    "templates": {
      explanation:
        "HTML or other template files used to render pages or messages. Often paired with a web framework.",
      startHere: false,
    },
    "static": {
      explanation:
        "Files served to the browser exactly as they are, such as images, CSS, and client-side JavaScript.",
      startHere: false,
    },
    "public": {
      explanation:
        "Static assets exposed directly at the website root, such as images, fonts, and favicon files.",
      startHere: false,
    },
    "assets": {
      explanation:
        "Images, fonts, icons, and other media used by the project or its documentation.",
      startHere: false,
    },
    "config": {
      explanation:
        "Configuration files that tell the app or its tools how to behave in different environments.",
      startHere: false,
    },
    "api": {
      explanation:
        "Code for the project's API (application programming interface), which lets other programs or frontends request data and actions.",
      startHere: false,
    },
    "bin": {
      explanation:
        "Command-line scripts or executables that can be run from a terminal.",
      startHere: false,
    },
    "package.json": {
      explanation:
        "The project manifest for Node.js and JavaScript projects. It names the project, lists runnable scripts, and declares dependencies.",
      startHere: true,
    },
    "package-lock.json": {
      explanation:
        "Locks exact dependency versions so everyone gets the same install. Usually generated by npm and not edited by hand.",
      startHere: false,
    },
    "requirements.txt": {
      explanation:
        "A list of Python packages the project needs. Usually installed with pip install -r requirements.txt.",
      startHere: true,
    },
    "pyproject.toml": {
      explanation:
        "Modern Python project configuration: package metadata, build settings, and tools such as linters or test runners.",
      startHere: true,
    },
    "setup.py": {
      explanation:
        "An older Python packaging script used to install or build the project. Many newer projects use pyproject.toml instead.",
      startHere: false,
    },
    "setup.cfg": {
      explanation:
        "Configuration for Python packaging and tools. It often works alongside setup.py or pyproject.toml.",
      startHere: false,
    },
    "dockerfile": {
      explanation:
        "Instructions for building a Docker container image of the project, including its runtime and dependencies.",
      startHere: false,
    },
    "docker-compose.yml": {
      explanation:
        "Defines multiple Docker containers, such as an app plus a database, and how to run them together.",
      startHere: false,
    },
    "makefile": {
      explanation:
        "Shortcut commands for common tasks, usually run as make <task>. Open it to see the available setup, test, or build commands.",
      startHere: false,
    },
    "tsconfig.json": {
      explanation:
        "TypeScript compiler settings, including which files to compile and how strict type checking should be.",
      startHere: false,
    },
    "eslint.config.js": {
      explanation:
        "Configuration for ESLint, a tool that checks JavaScript and TypeScript for style and likely bugs.",
      startHere: false,
    },
    "main.py": {
      explanation:
        "A common entry point for a Python program. Run it or read it to see how the application starts and flows.",
      startHere: true,
    },
    "index.js": {
      explanation:
        "A common JavaScript entry point. It often starts a Node.js app or shows which modules the package exports.",
      startHere: true,
    },
    "index.html": {
      explanation:
        "The main HTML page for a website or single-page app. The browser loads it first, and it pulls in CSS and JavaScript.",
      startHere: true,
    },
  };

  // Fallback hints keyed by lowercase file extension.
  const EXTENSION_HINTS = {
    ".md": "A Markdown document. Markdown adds simple formatting like headings and links, and is commonly used for docs and READMEs.",
    ".txt": "A plain text file, often used for notes, requirements, or simple data.",
    ".py": "A Python source file. Open it to see Python code that powers part of the project or its tooling.",
    ".js": "A JavaScript source file. It likely contains browser or Node.js code; check package.json for starting scripts.",
    ".mjs": "An ES-module JavaScript file. It contains JavaScript code that can use import and export.",
    ".cjs": "A CommonJS JavaScript file, typically used by Node.js code that uses require and module.exports.",
    ".jsx": "A JavaScript file that includes JSX syntax, commonly used with React to describe user interfaces.",
    ".ts": "A TypeScript source file. TypeScript adds type checking on top of JavaScript.",
    ".tsx": "A TypeScript file that includes JSX, commonly used with React and TypeScript.",
    ".json": "A JSON file, often used for configuration, structured data, or dependency metadata.",
    ".yml": "A YAML file, often used for configuration, CI workflows, or container setups.",
    ".yaml": "A YAML file, often used for configuration, CI workflows, or container setups.",
    ".toml": "A TOML configuration file, common in Python and Rust projects.",
    ".ini": "An INI-style configuration file with simple sections and key-value settings.",
    ".cfg": "A configuration file, often read by Python packaging or tooling.",
    ".html": "An HTML file, which defines the structure and content of a web page.",
    ".htm": "An HTML file, which defines the structure and content of a web page.",
    ".css": "A CSS file, which controls how a web page looks, including colors, spacing, and layout.",
    ".scss": "A Sass/SCSS stylesheet that compiles into CSS and adds useful features like nesting and variables.",
    ".sass": "A Sass stylesheet that compiles into CSS and adds useful features like nesting and variables.",
    ".less": "A Less stylesheet that compiles into CSS.",
    ".sh": "A shell script with commands that can be run in a terminal.",
    ".bash": "A Bash shell script with commands that can be run in a terminal.",
    ".ps1": "A PowerShell script with commands for Windows automation or setup.",
    ".sql": "A SQL file, likely containing database queries, table definitions, or migrations.",
    ".go": "A Go source file containing compiled Go code.",
    ".rs": "A Rust source file containing Rust code.",
    ".java": "A Java source file containing Java code.",
    ".rb": "A Ruby source file containing Ruby code.",
    ".php": "A PHP source file containing PHP code.",
    ".c": "A C source file containing C code.",
    ".h": "A C or C++ header file that declares functions, types, and constants.",
    ".cpp": "A C++ source file containing C++ code.",
    ".cs": "A C# source file containing C# code.",
    ".swift": "A Swift source file containing Swift code.",
    ".kt": "A Kotlin source file containing Kotlin code.",
    ".vue": "A Vue single-file component that combines a template, script, and styles.",
    ".svelte": "A Svelte component file that combines markup, script, and styles.",
    ".xml": "An XML file, often used for configuration or structured data.",
    ".csv": "A comma-separated values file containing tabular data.",
    ".lock": "A lockfile that pins exact dependency versions so installs are reproducible.",
  };

  function normalizeName(name) {
    return typeof name === "string" ? name.trim().toLowerCase() : "";
  }

  function ownEntry(key) {
    return Object.prototype.hasOwnProperty.call(DICTIONARY, key) ? DICTIONARY[key] : null;
  }

  function getExtension(name) {
    const lastDot = name.lastIndexOf(".");
    if (lastDot <= 0) {
      return "";
    }
    return name.slice(lastDot);
  }

  function findKnownEntry(key) {
    const exact = ownEntry(key);
    if (exact) {
      return exact;
    }

    if (/^readme(\.|$)/.test(key)) {
      return ownEntry("readme.md");
    }
    if (/^contributing(\.|$)/.test(key)) {
      return ownEntry("contributing.md");
    }
    if (/^(license|licence|copying)(\.|$)/.test(key)) {
      return ownEntry("license");
    }
    if (/^code[-_ ]?of[-_ ]?conduct(\.|$)/.test(key)) {
      return ownEntry("code_of_conduct.md");
    }
    if (/^security(\.|$)/.test(key)) {
      return ownEntry("security.md");
    }
    if (/^changelog(\.|$)/.test(key)) {
      return ownEntry("changelog.md");
    }
    if (/^dockerfile(\.|$)/.test(key)) {
      return ownEntry("dockerfile");
    }
    if (/^(docker-)?compose\.ya?ml$/.test(key)) {
      return ownEntry("docker-compose.yml");
    }
    if (/^requirements.*\.txt$/.test(key)) {
      return ownEntry("requirements.txt");
    }
    if (/^tsconfig.*\.json$/.test(key)) {
      return ownEntry("tsconfig.json");
    }
    if (/^\.env\.(example|sample|template)$/.test(key)) {
      return ownEntry(".env.example");
    }
    if (/^\.env\./.test(key)) {
      return ownEntry(".env");
    }
    if (/^test$/.test(key)) {
      return ownEntry("tests");
    }
    if (/^doc$/.test(key)) {
      return ownEntry("docs");
    }
    if (/^example$/.test(key)) {
      return ownEntry("examples");
    }
    if (/^script$/.test(key)) {
      return ownEntry("scripts");
    }
    if (/^template$/.test(key)) {
      return ownEntry("templates");
    }
    if (/^asset$/.test(key)) {
      return ownEntry("assets");
    }
    if (/^gnumakefile$/.test(key)) {
      return ownEntry("makefile");
    }
    if (/^\.eslintrc(\.|$)/.test(key)) {
      return ownEntry("eslint.config.js");
    }

    return null;
  }

  function buildFallback(name, type) {
    const displayName = name || "this item";

    if (type === "dir") {
      return {
        explanation:
          'A folder named "' +
          displayName +
          '". Its name is not one of the common conventions, so open it on GitHub or check the README to see what it contains.',
        startHere: false,
      };
    }

    const extension = getExtension(name);
    if (extension && Object.prototype.hasOwnProperty.call(EXTENSION_HINTS, extension)) {
      return {
        explanation: EXTENSION_HINTS[extension],
        startHere: false,
      };
    }

    if (name.charAt(0) === ".") {
      return {
        explanation:
          "A hidden configuration file. Dotfiles usually control tooling, editor settings, or project conventions. Check the README before changing it.",
        startHere: false,
      };
    }

    return {
      explanation:
        'A file named "' +
        displayName +
        '". Its purpose is not obvious from the name, so check the README or open it on GitHub to inspect it.',
      startHere: false,
    };
  }

  function lookup(name, type) {
    const key = normalizeName(name);
    const known = findKnownEntry(key);
    if (known) {
      return {
        explanation: known.explanation,
        startHere: Boolean(known.startHere),
      };
    }
    return buildFallback(key, type);
  }

  global.RepoFileDictionary = {
    dictionary: DICTIONARY,
    lookup: lookup,
  };
})(window);
