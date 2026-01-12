# Quick Start: Automated AWS Deployment

**Time to Deploy**: 15-20 minutes (automated)
**Cost**: $0 (AWS Free Tier)

---

## Prerequisites (5 minutes)

### 1. Install AWS CLI

```bash
# macOS
brew install awscli

# Linux
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

### 2. Install jq (JSON parser)

```bash
# macOS
brew install jq

# Linux
sudo apt-get install jq  # Ubuntu/Debian
```

### 3. Configure AWS

```bash
aws configure
```

Enter:
- **AWS Access Key ID**: (from AWS Console → Security Credentials)
- **AWS Secret Access Key**: (from AWS Console)
- **Default region**: `us-east-1`
- **Output format**: `json`

### 4. Choose Deployment Method

**Option A: Deploy from Local Machine** (Default, No GitHub needed)
```bash
# Nothing to configure - deploys directly from your local files
export DEPLOY_METHOD=local
```

**Option B: Deploy from GitHub** (Optional)
```bash
export DEPLOY_METHOD=github
export GITHUB_REPO_URL="https://github.com/YOUR_USERNAME/espresso.git"
```

---

## Deploy (15-20 minutes)

### Step 1: Make Scripts Executable

```bash
chmod +x deploy/deploy-aws.sh deploy/teardown-aws.sh
```

### Step 2: Run Deployment (Local)

```bash
# Default: deploys from your local machine
./deploy/deploy-aws.sh
```

**OR** deploy from GitHub:
```bash
export DEPLOY_METHOD=github
export GITHUB_REPO_URL="https://github.com/YOUR_USERNAME/espresso.git"
./deploy/deploy-aws.sh
```

**What happens**:
```
[INFO] Checking prerequisites...
[INFO] Prerequisites check passed ✓
[INFO] Creating EC2 key pair...
[INFO] Key pair created and saved to trial-issues-keypair.pem ✓
[INFO] Creating security groups...
[INFO] Security groups configured ✓
[INFO] Creating RDS PostgreSQL instance...
[INFO] This will take 5-10 minutes...
[INFO] Waiting for RDS instance to be available...
[INFO] RDS instance created ✓
[INFO] Creating EC2 instance...
[INFO] EC2 instance created ✓
[INFO] Deploying application to EC2...
[INFO] Application deployed ✓
[INFO] Validating deployment...
[INFO] Health check passed ✓

==========================================
  🎉 Deployment Complete!
==========================================

Health Check URL:
  http://xx.xx.xx.xx:3000/health

SSH Access:
  ssh -i trial-issues-keypair.pem ec2-user@xx.xx.xx.xx
```

### Step 3: Test Deployment

Open in browser or curl:
```bash
curl http://[EC2-PUBLIC-IP]:3000/health
```

Expected:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-08T...",
  "database": "connected"
}
```

---

## What Was Created?

| Resource | Details |
|----------|---------|
| **RDS PostgreSQL** | db.t3.micro, trial_issues database |
| **EC2 Instance** | t2.micro, Amazon Linux 2023 |
| **Security Groups** | EC2 (SSH + HTTP 3000), RDS (PostgreSQL) |
| **Key Pair** | trial-issues-keypair.pem (for SSH) |
| **Application** | Node.js app running with PM2 |

All credentials saved to: `deployment-info.txt`

---

## Monitor Application

### SSH to EC2

```bash
ssh -i trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
```

### View Logs

```bash
pm2 logs trial-issues-api
```

### Check Status

```bash
pm2 status
pm2 monit
```

---

## Cleanup (After 2 Weeks)

Delete all AWS resources:

```bash
./deploy/teardown-aws.sh
```

Confirms with: `Are you sure? (type 'yes' to confirm):`

---

## Troubleshooting

### "AWS CLI not found"
```bash
aws --version  # Check installation
```

### "jq not found"
```bash
jq --version  # Check installation
brew install jq  # Install if missing
```

### "AWS credentials not configured"
```bash
aws configure  # Set up credentials
aws sts get-caller-identity  # Verify
```

### "Health check returns 503"
```bash
# SSH to EC2 and check logs
ssh -i trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
pm2 logs trial-issues-api --lines 50
```

### "Can't SSH to EC2"
```bash
# Fix permissions
chmod 400 trial-issues-keypair.pem

# Update security group with new IP
./deploy/update-security-group.sh  # If IP changed
```

---

## Timeline

```
Prerequisites:     5 min
Deploy Script:    15-20 min
  ├─ RDS:         10 min (wait time)
  ├─ EC2:          2 min
  ├─ App Deploy:   3 min
  └─ Validation:   1 min
──────────────────────
Total:            20-25 min
```

---

## Redeploying Code Updates (Milestone 2+)

After the initial deployment, use the **redeploy script** to update only the application code:

```bash
./deploy/redeploy-aws.sh
```

**What it does**:
- ✅ Transfers updated code to existing EC2 instance
- ✅ Preserves .env file (database credentials)
- ✅ Installs new dependencies
- ✅ Restarts application with PM2
- ✅ Validates health check

**Timeline**: 1-2 minutes (much faster than full deployment)

**When to use**:
- Milestone 2+ feature updates
- Bug fixes
- Code improvements

**When NOT to use**:
- Initial deployment (use `deploy-aws.sh`)
- Infrastructure changes (RDS, EC2 size changes)

---

## Next Steps

1. ✅ Share health check URL with stakeholders
2. ✅ Continue local development (Milestone 2)
3. ✅ Re-deploy updates: `./deploy/redeploy-aws.sh`
4. ✅ Cleanup after 2 weeks: `./deploy/teardown-aws.sh`

---

**Status**: Ready to deploy! 🚀
