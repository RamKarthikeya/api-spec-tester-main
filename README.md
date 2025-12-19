# API Spec Tester

An intelligent API testing tool that automatically generates and executes test cases from OpenAPI specifications using AI.

## Features

- 📝 Import OpenAPI/Swagger specifications (JSON/YAML)
- 🤖 AI-powered test case generation using Gemini
- 🧪 Automated test execution with detailed results
- 📊 Comprehensive test coverage (positive, negative, boundary, security tests)
- 💾 Test case management and history
- 🎯 Real-time API testing with response validation

## Getting Started

### Prerequisites

- Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- Supabase account (for backend services)

### Installation

```sh
# Step 1: Clone the repository
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory
cd api-spec-tester-main

# Step 3: Install the dependencies
npm i

# Step 4: Start the development server
npm run dev
```

### Configuration

The application requires a Gemini API key for AI-powered test generation. This is configured via the `LOVABLE_API_KEY` environment variable in your Supabase Edge Functions.

## Technologies Used

This project is built with:

- **Frontend**: React, TypeScript, Vite
- **UI Components**: shadcn-ui, Tailwind CSS
- **Backend**: Supabase (Edge Functions, Database)
- **AI**: Google Gemini 2.5 Flash (via AI Gateway)

## Development

### Local Development

```sh
npm run dev
```

The application will be available at `http://localhost:8080`

### Building for Production

```sh
npm run build
```

## How It Works

1. **Import API Spec**: Upload your OpenAPI/Swagger specification
2. **AI Analysis**: The system analyzes your API endpoints and schemas
3. **Test Generation**: AI generates comprehensive test cases covering various scenarios
4. **Execution**: Tests are executed against your API endpoints
5. **Results**: View detailed test results and coverage metrics
