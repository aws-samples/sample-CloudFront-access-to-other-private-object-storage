#!/bin/bash

# 带 cdk-nag 安全检查的部署脚本

set -e

echo "🔍 Running cdk-nag security checks..."

# 运行 cdk-nag 检查
npx cdk synth --app "npx ts-node --prefer-ts-exts bin/app.ts"

if [ $? -eq 0 ]; then
    echo "✅ Security checks passed!"
    echo ""
    echo "🚀 Deploying stack..."
    
    # 如果检查通过，执行部署
    npx cdk deploy --app "npx ts-node --prefer-ts-exts bin/app.ts" --require-approval never
    
    echo ""
    echo "✅ Deployment completed!"
    echo "📝 Remember to replace the placeholder values in the Lambda function code:"
    echo "   - SECRET_ID"
    echo "   - SECRET_KEY" 
    echo "   - BUCKET"
    echo "   - REGION"
else
    echo "❌ Security checks failed. Please fix the issues before deploying."
    exit 1
fi
