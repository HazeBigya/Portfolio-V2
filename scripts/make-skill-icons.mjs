// Official icons for the skills board -> data/skill-icons.json and public/logos. Dev-only.
// AWS and Playwright left simple-icons, so those two come from its version 11.
// AWS service icons come from the aws-icons package. A tool without a mark is printed as text.
import { access, writeFile } from "node:fs/promises";
import * as icons from "simple-icons";

const AWS = "https://cdn.jsdelivr.net/npm/aws-icons@3.3.0/icons/architecture-service/";
// name: [icon, tile colour]
const LIST = {
  AWS: ["old:amazonaws", "#ff9900"], TypeScript: ["siTypescript"], React: ["siReact", "#149eca"], "Node.js": ["siNodedotjs", "#3f8a35"], Supabase: ["siSupabase", "#1f9d6b"],
  PostgreSQL: ["siPostgresql"], Python: ["siPython"], "Next.js": ["siNextdotjs", "#f6efe6"], Terraform: ["siTerraform"], Playwright: ["old:playwright", "#2f9e41"], GraphQL: ["siGraphql"],
  Docker: ["siDocker", "#2563eb"], "GitHub Actions": ["siGithubactions"], Redis: ["siRedis"], NestJS: ["siNestjs"], LangGraph: ["siLanggraph", "#2f7fb8"], JavaScript: ["siJavascript"],
  Tailwind: ["siTailwindcss", "#0891b2"], Flutter: ["siFlutter"], MongoDB: ["siMongodb"], Vite: ["siVite"], Bun: ["siBun", "#f6d9b8"], Laravel: ["siLaravel"], Vue: ["siVuedotjs", "#2f9a6c"],
  jQuery: ["siJquery"], Express: ["siExpress", "#e9e4dc"], FastAPI: ["siFastapi"], MySQL: ["siMysql"], WebRTC: ["siWebrtc", "#3b4a55"], Jenkins: ["siJenkins"], Vitest: ["siVitest", "#4f8a10"],
  Lambda: ["aws:lambda", "#d86613"], AppSync: ["aws:appsync", "#d6246e"], DynamoDB: ["aws:dynamodb", "#3b48cc"], S3: ["aws:s3", "#3f8624"], CloudFront: ["aws:cloudfront", "#7b46d8"],
  "Step Functions": ["aws:stepfunctions", "#d6246e"], IVS: ["aws:ivs:AmazonInteractiveVideoService", "#d86613"], Bedrock: ["aws:bedrock:AmazonBedrock", "#0b9a80"],
  AgentCore: ["aws:agentcore:AmazonBedrockAgentCore", "#0b9a80"], MediaConvert: ["aws:mediaconvert:AWSElementalMediaConvert", "#d86613"], Firehose: ["aws:firehose:AmazonDataFirehose", "#7b46d8"],
  Glue: ["aws:glue:AWSGlue", "#7b46d8"], Athena: ["aws:athena:AmazonAthena", "#7b46d8"], Cognito: ["aws:cognito:AmazonCognito", "#d0304a"], KMS: ["aws:kms:AWSKeyManagementService", "#d0304a"],
  "IoT Core": ["aws:iotcore:AWSIoTCore", "#3f8624"], SQS: ["aws:sqs:AmazonSimpleQueueService", "#d6246e"], CDK: ["aws:cdk:AWSCloudDevelopmentKit", "#3b48cc"],
  CloudFormation: ["aws:cloudformation:AWSCloudFormation", "#d6246e"], CodeBuild: ["aws:codebuild:AWSCodeBuild", "#3b48cc"],
};
const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const out = {};
for (const [name, [icon, bg]] of Object.entries(LIST)) {
  if (icon.startsWith("aws:")) {
    const [, file, remote] = icon.split(":");
    const path = `public/logos/${file}.svg`;
    if (remote) await access(path).catch(async () => writeFile(path, (await get(`${AWS}${remote}.svg`)).replace("<svg ", '<svg width="64" height="64" ')));
    out[name] = { bg, img: `/logos/${file}.svg` };
  } else if (icon.startsWith("old:")) {
    const svg = await get(`https://cdn.jsdelivr.net/npm/simple-icons@11.0.0/icons/${icon.slice(4)}.svg`);
    out[name] = { bg, path: svg.match(/ d="([^"]+)"/)[1] };
  } else out[name] = { bg: bg ?? "#" + icons[icon].hex, path: icons[icon].path };
}
await writeFile("data/skill-icons.json", JSON.stringify(out, null, 1) + "\n");
console.log(Object.keys(out).length, "icons");
