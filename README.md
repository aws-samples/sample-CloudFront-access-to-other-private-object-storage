# Sample for CloudFront Access Other Object Storages

这个CDK项目创建一个Lambda@Edge函数，用于在CloudFront中实现对其他对象存储中私有存储桶的访问。支持在同一账号下部署多个实例。

## 特性

- ✅ 支持多实例部署（通过后缀区分）
- ✅ 避免Export名称冲突
- ✅ 直接指向COS域名，仅添加签名参数
- ✅ 手动配置敏感信息（避免Lambda@Edge环境变量限制）
- ✅ 集成 cdk-nag 安全检查
- ✅ 使用腾讯云COS为例，其他对象存储桶的使用方式类似

## 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 部署Lambda@Edge函数

选择以下任一方式部署：

```bash
# 方式1: 使用时间戳作为后缀（自动生成）
./deploy.sh

# 方式2: 使用自定义后缀（推荐用于多环境）
./deploy-custom.sh prod    # 生产环境
./deploy-custom.sh test    # 测试环境
./deploy-custom.sh dev     # 开发环境

# 方式3: 带安全检查的部署（推荐）
./deploy-with-nag.sh       # 先运行 cdk-nag 安全检查，通过后再部署
```

### 3. 配置Lambda函数

1. 打开AWS Lambda控制台（us-east-1区域）
2. 找到部署的函数（名称包含您指定的后缀）
3. 编辑代码，替换以下占位符：
   ```python
   SECRET_ID = 'REPLACE_WITH_YOUR_TENCENT_SECRET_ID'
   SECRET_KEY = 'REPLACE_WITH_YOUR_TENCENT_SECRET_KEY'
   BUCKET = 'REPLACE_WITH_YOUR_COS_BUCKET'
   REGION = 'REPLACE_WITH_YOUR_COS_REGION'
   ```
4. 点击Deploy保存更改
5. 发布新版本（Actions → Publish new version）

### 4. 配置CloudFront

1. 创建或编辑CloudFront分配
2. 配置Origin:
   ```json
   {
     "Origins": [
       {
         "Id": "tencent-cos-origin",
         "DomainName": "your-bucket.cos.ap-beijing.myqcloud.com",
         "CustomOriginConfig": {
           "HTTPPort": 80,
           "HTTPSPort": 443,
           "OriginProtocolPolicy": "https-only"
         }
       }
     ]
   }
   ```
3. 配置Behavior中的Lambda@Edge关联：
   ```json
   {
     "LambdaFunctionAssociations": [
       {
         "EventType": "origin-request",
         "LambdaFunctionARN": "arn:aws:lambda:us-east-1:123456789012:function:TencentCosCloudFrontStack-{suffix}:1"
       }
     ]
   }
   ```

## 工作原理

1. CloudFront收到请求
2. Lambda@Edge函数在origin-request阶段被触发
3. 函数为当前请求生成腾讯云COS签名参数
4. 将签名参数添加到查询字符串
5. CloudFront使用带签名的URL访问COS

## 清理资源

删除特定后缀的Stack：
```bash
# 删除生产环境
npx cdk destroy TencentCosCloudFrontStack-prod --app "npx ts-node --prefer-ts-exts bin/app.ts"

# 删除测试环境
npx cdk destroy TencentCosCloudFrontStack-test --app "npx ts-node --prefer-ts-exts bin/app.ts"
```

## 注意事项

- Lambda@Edge必须部署在us-east-1区域
- 不支持环境变量，需要手动替换代码中的占位符
- 使用Lambda函数的版本ARN，不能使用$LATEST
- 建议配置适当的CloudFront缓存策略
- 确保腾讯云COS的CORS配置允许CloudFront域名访问

## 目录结构

```
.
├── bin/
│   └── app.ts              # CDK应用入口
├── lib/
│   └── stack.ts           # Stack定义
├── deploy.sh              # 自动后缀部署脚本
├── deploy-custom.sh       # 自定义后缀部署脚本
├── package.json          # 项目依赖
├── tsconfig.json         # TypeScript配置
├── cdk.json             # CDK配置
└── README.md            # 说明文档
```

## 常见问题

### Q: 如何在同一账号下部署多个实例？
A: 使用不同的后缀名部署：
```bash
./deploy-custom.sh instance1
./deploy-custom.sh instance2
```

### Q: 如何查看部署的Lambda函数版本ARN？
A: 部署完成后会显示在输出中，或在CloudFormation控制台的Outputs标签页查看

### Q: 更新Lambda函数代码后如何更新CloudFront？
A: 
1. 在Lambda控制台更新代码
2. 发布新版本
3. 更新CloudFront的Lambda关联为新版本ARN

### Q: 如何监控Lambda@Edge的执行情况？
A: 在CloudWatch Logs中查看，日志组位于最接近用户的边缘位置区域
