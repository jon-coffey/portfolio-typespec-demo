import { execSync } from 'node:child_process';

const openApiPath = '../generated/openapi.yaml';
const outFile = './src/app/portfolio-types.generated.ts';

execSync(`npx openapi-typescript ${openApiPath} -o ${outFile}`, {
  stdio: 'inherit',
});

console.log(`Generated ${outFile} from ${openApiPath}`);
