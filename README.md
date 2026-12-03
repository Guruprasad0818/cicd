# LifeLink – Secure Blood Donation Network

LifeLink is a full-stack microservices application connecting hospitals and registered blood donors.

## Architecture

- React frontend
- API gateway on port 3000
- User Service on port 3001
- Request Service on port 3002
- Notification Service on port 3003
- PostgreSQL on port 5432

## Local Docker startup

1. Copy the environment templates:

   ```powershell
   Copy-Item database/.env.example database/.env
   Copy-Item .env.example .env
   ```

2. Replace placeholders in the local `.env` and `database/.env` files.

3. Start the complete stack:

   ```powershell
   docker compose up --build
   ```

4. Open:

   - Frontend: [http://127.0.0.1:5173](http://127.0.0.1:5173)
   - API gateway: [http://127.0.0.1:3000/health](http://127.0.0.1:3000/health)
   - PostgreSQL: `localhost:5432`

## Stop the stack

```powershell
docker compose down
```

To remove local database data:

```powershell
docker compose down -v
```

## Development services

Run individual services with their local `.env` files:

```powershell
cd services/user-service; npm start
cd services/request-service; npm start
cd services/notification-service; npm start
cd services/api-gateway; npm start
cd frontend; npm run dev
```

## Tests

```powershell
cd services/user-service; npm test
cd services/request-service; npm test
cd services/notification-service; npm test
cd services/api-gateway; npm test
cd frontend; npm run lint; npm run build
```

## AWS Terraform infrastructure

The `terraform/` directory provisions the LifeLink VPC, bastion, ECR repository,
private EKS cluster, and private PostgreSQL RDS instance. Terraform uses the
standard AWS credential chain; configure AWS credentials before deployment.
RDS generates and stores its master password in Secrets Manager.

```powershell
cd terraform
terraform init
terraform validate
terraform plan
terraform apply
```

Customize inputs with command-line `-var` options or an untracked `terraform.tfvars`
file. The default bastion has no SSH ingress and is managed through AWS Systems
Manager. If SSH is required, set `bastion_ssh_allowed_cidr_blocks` to trusted
source CIDRs only. The EKS API endpoint and RDS instance are private.

## Security

- JWT authentication
- bcrypt password hashing
- Role-based authorization
- Helmet security headers
- CORS allowlists
- Rate limiting at the gateway
- Environment-based secrets

Never commit real credentials or production `.env` files.
