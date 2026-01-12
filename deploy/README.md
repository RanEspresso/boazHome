# Automated AWS Deployment Scripts

This directory contains automated deployment scripts for the Trial Issue Log API.

## 📋 Prerequisites

Before running the deployment scripts, ensure you have:

### 1. AWS CLI Installed

**macOS**:
```bash
brew install awscli
```

**Linux**:
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

**Windows**:
Download from: https://aws.amazon.com/cli/

### 2. AWS CLI Configured

```bash
aws configure
```

You'll need:
- AWS Access Key ID
- AWS Secret Access Key
- Default region (recommend: `us-east-1`)
- Default output format: `json`

### 3. jq Installed (JSON parser)

**macOS**:
```bash
brew install jq
```

**Linux**:
```bash
sudo apt-get install jq  # Ubuntu/Debian
sudo yum install jq      # Amazon Linux/CentOS
```

### 4. Choose Deployment Method

**Default: Local Deployment** (No GitHub needed)

The script deploys directly from your local machine by default. No configuration required!

**Optional: GitHub Deployment**

If you prefer to deploy from GitHub:
```bash
export DEPLOY_METHOD=github
export GITHUB_REPO_URL="https://github.com/YOUR_USERNAME/espresso.git"
```

Make sure your repository is **public** or you have SSH keys configured on EC2.

---

## 🚀 Deployment

### Step 1: Make Scripts Executable

```bash
chmod +x deploy/deploy-aws.sh
chmod +x deploy/teardown-aws.sh
```

### Step 2: Run Deployment Script

```bash
cd /path/to/espresso
./deploy/deploy-aws.sh
```

**What it does**:
1. ✅ Checks prerequisites (AWS CLI, jq, credentials)
2. ✅ Creates EC2 key pair (saves to `trial-issues-keypair.pem`)
3. ✅ Creates security groups for EC2 and RDS
4. ✅ Creates RDS PostgreSQL instance (5-10 min wait)
5. ✅ Launches EC2 instance
6. ✅ Deploys application code to EC2
7. ✅ Installs Node.js and PM2
8. ✅ Starts application with PM2
9. ✅ Validates health check endpoint
10. ✅ Saves deployment info to `deployment-info.txt`

**Estimated Time**: 15-20 minutes total

### Step 3: Test Deployment

After deployment completes, test the health check:

```bash
# URL will be displayed at the end of deployment
curl http://[EC2-PUBLIC-IP]:3000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-08T...",
  "database": "connected"
}
```

---

## 📄 Deployment Info

All deployment details are saved to `deployment-info.txt`:
- RDS endpoint and credentials
- EC2 public IP
- SSH access command
- Health check URL

**⚠️ IMPORTANT**: Keep `deployment-info.txt` secure! It contains database credentials.

---

## 🔧 Configuration Options

You can customize deployment by setting environment variables:

```bash
# Change AWS region
export AWS_REGION=us-west-2

# Change GitHub repository
export GITHUB_REPO_URL=https://github.com/yourusername/espresso.git

# Run deployment
./deploy/deploy-aws.sh
```

---

## 📊 What Gets Created

| Resource | Type | Name/ID | Cost |
|----------|------|---------|------|
| RDS PostgreSQL | db.t3.micro | trial-issues-db | Free tier (750 hrs/month) |
| EC2 Instance | t2.micro | trial-issues-api | Free tier (750 hrs/month) |
| Security Group (RDS) | VPC SG | trial-issues-rds-sg | Free |
| Security Group (EC2) | VPC SG | trial-issues-ec2-sg | Free |
| Key Pair | EC2 Key | trial-issues-keypair | Free |

**Total Cost**: $0 within AWS free tier limits

---

## 🔄 Redeploying Code Updates (Milestone 2+)

After the initial deployment, use the **redeploy script** for code updates without rebuilding infrastructure:

```bash
./deploy/redeploy-aws.sh
```

**What it does**:
1. Finds existing EC2 instance
2. Transfers updated code (excludes node_modules, .env)
3. Preserves existing .env file with database credentials
4. Installs fresh dependencies
5. Restarts application with PM2
6. Validates health check

**Timeline**: 1-2 minutes

**When to use**:
- Milestone 2+ feature updates
- Bug fixes and improvements
- Code changes only

**When NOT to use**:
- Initial deployment (use `deploy-aws.sh`)
- Infrastructure changes (RDS, EC2, security groups)
- Database credential changes

### Redeploying with Database Migrations

When your update includes database schema changes (new migrations), use:

```bash
# Redeploy code and run all migrations
./deploy/redeploy-aws.sh --with-migrations

# Redeploy code and run specific migration (e.g., 002_add_fts_index.sql)
./deploy/redeploy-aws.sh --migrate 002
```

**Example output**:
```bash
[INFO] Found EC2 instance: xx.xx.xx.xx ✓
[INFO] Transferring files to EC2...
[INFO] Files transferred ✓
[INFO] Dependencies installed ✓
[INFO] Application restarted ✓
[INFO] Health check passed ✓
🚀 Redeployment Complete!
```

---

## 🗃️ Running Database Migrations

For running migrations independently (without redeploying code):

```bash
# Run all migrations
./deploy/run-migrations.sh

# Run specific migration
./deploy/run-migrations.sh 002

# List available migrations
./deploy/run-migrations.sh --list
```

**What it does**:
1. Connects to EC2 instance
2. Installs PostgreSQL client if needed
3. Copies migration file(s) to EC2
4. Executes against RDS via EC2 (RDS is not publicly accessible)
5. Cleans up temporary files

**Use cases**:
- Running new migrations on existing deployment
- Re-running migrations after rollback
- Testing migration scripts on AWS

**Example: Deploying Milestone 3 (Search, Filter, Analytics)**
```bash
# Option 1: Redeploy code + run migration 002
./deploy/redeploy-aws.sh --migrate 002

# Option 2: Run migration separately
./deploy/run-migrations.sh 002
```

---

## 🧹 Cleanup (After 2 Weeks)

To delete all AWS resources and avoid charges:

```bash
./deploy/teardown-aws.sh
```

**What it does**:
1. Terminates EC2 instance
2. Deletes RDS database (no backup)
3. Deletes security groups
4. Deletes key pair (AWS and local file)
5. Removes `deployment-info.txt`

**⚠️ WARNING**: This is **irreversible**. All data will be lost.

---

## 🐛 Troubleshooting

### Issue: "AWS CLI not found"

**Solution**:
```bash
# Install AWS CLI (see Prerequisites section)
aws --version  # Verify installation
```

### Issue: "jq not found"

**Solution**:
```bash
# macOS
brew install jq

# Linux
sudo apt-get install jq
```

### Issue: "AWS credentials not configured"

**Solution**:
```bash
aws configure
# Enter your AWS Access Key ID and Secret Access Key
```

### Issue: "Deployment fails during RDS creation"

**Possible causes**:
- RDS instance with same name already exists
- AWS free tier limit exceeded
- Insufficient IAM permissions

**Solution**:
```bash
# Check existing RDS instances
aws rds describe-db-instances --region us-east-1

# Delete conflicting instance if needed
aws rds delete-db-instance --db-instance-identifier trial-issues-db --skip-final-snapshot
```

### Issue: "Health check returns 503"

**Diagnosis**:
```bash
# SSH to EC2 and check logs
ssh -i trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
pm2 logs trial-issues-api
```

**Common causes**:
- RDS security group not allowing EC2 connection
- Wrong database credentials in .env
- RDS instance not fully available yet

**Solution**:
```bash
# Verify security groups
aws ec2 describe-security-groups --region us-east-1 --filters "Name=group-name,Values=trial-issues-rds-sg"

# Check RDS status
aws rds describe-db-instances --db-instance-identifier trial-issues-db --region us-east-1
```

### Issue: "Can't SSH to EC2"

**Possible causes**:
- Key pair permissions incorrect
- Your IP changed
- Security group not allowing your IP

**Solution**:
```bash
# Fix key permissions
chmod 400 trial-issues-keypair.pem

# Update security group with new IP
MY_IP=$(curl -s https://checkip.amazonaws.com)
aws ec2 authorize-security-group-ingress \
  --group-name trial-issues-ec2-sg \
  --protocol tcp --port 22 --cidr "${MY_IP}/32" \
  --region us-east-1
```

---

## 🔍 Monitoring

### View Application Logs

```bash
# SSH to EC2
ssh -i trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]

# View PM2 logs
pm2 logs trial-issues-api

# View PM2 status
pm2 status

# View system metrics
pm2 monit
```

### Check RDS Status

```bash
aws rds describe-db-instances \
  --db-instance-identifier trial-issues-db \
  --region us-east-1 \
  --query 'DBInstances[0].DBInstanceStatus'
```

### Check EC2 Status

```bash
aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=trial-issues-api" \
  --region us-east-1 \
  --query 'Reservations[0].Instances[0].State.Name'
```

---

## 📚 Additional Resources

- [AWS CLI Documentation](https://docs.aws.amazon.com/cli/)
- [AWS Free Tier](https://aws.amazon.com/free/)
- [PM2 Documentation](https://pm2.keymetrics.io/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## 🔐 Security Notes

1. **deployment-info.txt** contains sensitive credentials - never commit to git
2. **trial-issues-keypair.pem** is your SSH key - keep it secure (chmod 400)
3. Security groups allow public access on port 3000 - for testing only
4. For production, use:
   - Application Load Balancer with HTTPS
   - AWS Secrets Manager for credentials
   - Private subnets for RDS
   - Restricted security group rules

---

## 📝 Script Customization

### Change Instance Sizes

Edit `deploy-aws.sh`:
```bash
# Use larger instances if needed
EC2_INSTANCE_TYPE="t3.small"
RDS_INSTANCE_CLASS="db.t3.small"
```

### Change Database Configuration

Edit `deploy-aws.sh`:
```bash
# Use different PostgreSQL version
RDS_ENGINE_VERSION="15.3"

# Increase storage
RDS_ALLOCATED_STORAGE="50"
```

### Add Tags

Edit `deploy-aws.sh`:
```bash
# Add custom tags to resources
--tags "Key=Project,Value=YourProject" "Key=Owner,Value=YourName"
```

---

**Version**: 1.0
**Last Updated**: 2026-01-08
**Status**: Ready for use ✅
