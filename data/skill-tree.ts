/* The skills board: six branches, and which tools I have wired together.
 * A link means the two work together directly. */
export type Branch = { title: string; text: string; tools: string[] }

export const BRANCHES: Branch[] = [
  {
    title: "What people touch",
    text: "Screens, editors and phone apps. TypeScript everywhere, React for most of it, Flutter when it has to live in a pocket.",
    tools: ["TypeScript", "React", "JavaScript", "Next.js", "IMG.LY", "Tailwind", "Vite", "Flutter", "Vue", "jQuery"],
  },
  {
    title: "What answers them",
    text: "One typed GraphQL graph on AppSync, small Lambda functions behind it, and Step Functions for work that takes many steps.",
    tools: ["GraphQL", "Node.js", "AppSync", "Lambda", "Step Functions", "Python", "Bun", "NestJS", "SQS", "FastAPI", "Express", "Laravel"],
  },
  {
    title: "What remembers",
    text: "Postgres and DynamoDB for the truth, Valkey for what is true right now, S3 with Glue and Athena for the history.",
    tools: ["PostgreSQL", "DynamoDB", "Supabase", "Valkey", "S3", "Redis", "Glue", "Athena", "MongoDB", "MySQL"],
  },
  {
    title: "What goes out live",
    text: "Video on Amazon IVS over WebRTC, recordings as adaptive HLS, and the telemetry that says who is really watching.",
    tools: ["IVS", "WebRTC", "MediaConvert", "HLS", "CloudFront", "Firehose", "WebSockets", "IoT Core", "Cognito", "KMS"],
  },
  {
    title: "What thinks",
    text: "RAG on Amazon Bedrock, agents on AgentCore with LangGraph, and guardrails, so that every answer can show its source.",
    tools: ["Bedrock", "AgentCore", "RAG", "LangGraph", "Knowledge Bases", "Agents", "Embeddings", "Guardrails", "Vector DBs", "Semantic Search", "LLMs", "Failover"],
  },
  {
    title: "What keeps it standing",
    text: "Infrastructure written as code, tests that run on every change, and releases across several accounts and regions.",
    tools: ["AWS", "Terraform", "GitHub Actions", "Playwright", "Docker", "CDK", "CodeBuild", "CloudFormation", "Vitest", "Jenkins"],
  },
]

export const LINKS: [string, string][] = [
  ["React", "TypeScript"], ["React", "AppSync"], ["React", "IMG.LY"], ["React", "Supabase"], ["React", "Vite"], ["React", "Tailwind"], ["Next.js", "React"],
  ["TypeScript", "Node.js"], ["Flutter", "AppSync"], ["IVS", "React"], ["Vue", "JavaScript"], ["jQuery", "JavaScript"],
  ["GraphQL", "AppSync"], ["AppSync", "Lambda"], ["AppSync", "DynamoDB"], ["AppSync", "Cognito"], ["AppSync", "WebSockets"], ["AppSync", "IVS"],
  ["Lambda", "Valkey"], ["Lambda", "Step Functions"], ["Lambda", "Bedrock"], ["Lambda", "Firehose"], ["Step Functions", "SQS"], ["Step Functions", "AgentCore"],
  ["NestJS", "Node.js"], ["NestJS", "PostgreSQL"], ["Express", "Node.js"], ["Bun", "TypeScript"], ["Python", "AgentCore"], ["Python", "LangGraph"], ["FastAPI", "Python"], ["Laravel", "MySQL"],
  ["Supabase", "PostgreSQL"], ["Firehose", "S3"], ["S3", "Glue"], ["Glue", "Athena"], ["S3", "Knowledge Bases"], ["S3", "CloudFront"], ["S3", "KMS"], ["S3", "MediaConvert"], ["Valkey", "Redis"],
  ["IVS", "WebRTC"], ["MediaConvert", "HLS"], ["HLS", "CloudFront"], ["IoT Core", "AppSync"],
  ["Bedrock", "RAG"], ["Bedrock", "AgentCore"], ["Bedrock", "Guardrails"], ["Bedrock", "Failover"], ["Bedrock", "LLMs"], ["RAG", "Knowledge Bases"], ["RAG", "Vector DBs"], ["RAG", "Semantic Search"],
  ["AgentCore", "LangGraph"], ["AgentCore", "Terraform"], ["AgentCore", "DynamoDB"], ["LangGraph", "Agents"], ["Embeddings", "Vector DBs"], ["Embeddings", "Semantic Search"],
  ["Terraform", "AWS"], ["CDK", "CloudFormation"], ["CDK", "Lambda"], ["CodeBuild", "AWS"], ["GitHub Actions", "Playwright"], ["GitHub Actions", "Vitest"], ["Playwright", "React"], ["Docker", "PostgreSQL"], ["Jenkins", "Docker"], ["CloudFormation", "CloudFront"], ["MongoDB", "Node.js"],
]

export const linked = (name: string) => LINKS.flatMap(([a, b]) => (a === name ? [b] : b === name ? [a] : []))
