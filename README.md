# MiniMart — Simple Two-Tier E-Commerce Demo

MiniMart is a small learning project for deploying a Node.js application with a MySQL database on AWS Elastic Beanstalk. It also includes a Dockerfile so you can build an image and push it to Amazon ECR.

## Features

- Responsive product storefront
- Category filters
- Add products to a shopping bag
- Remove products from the bag
- Sample checkout that stores orders in MySQL
- Database tables and sample products are initialized automatically
- Health endpoint: `/health`

> This is a learning/demo application. It does not process payments and is not production-hardened.

## Architecture

- **Application tier:** Node.js + Express, hosted on an EC2 instance managed by Elastic Beanstalk
- **Database tier:** Amazon RDS for MySQL
- **Container option:** Docker image stored in Amazon ECR

The browser sends requests to the Express application. The Express application reads products and writes orders to MySQL.

## Requirements

- Node.js 20 or later (for local development)
- MySQL 8.x, or an Amazon RDS MySQL instance
- Docker (for container build)

## 1. Run locally

1. Create a MySQL database and user, or use a local MySQL server.
2. Copy `.env.example` to `.env` and fill in your database details.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Set the environment variables in your terminal (or use a local environment-variable loader).

   Linux/macOS example:

   ```bash
   export DB_HOST=127.0.0.1
   export DB_PORT=3306
   export DB_USER=minimart_user
   export DB_PASSWORD='your-password'
   export DB_NAME=minimart
   npm start
   ```

   PowerShell example:

   ```powershell
   $env:DB_HOST="127.0.0.1"
   $env:DB_PORT="3306"
   $env:DB_USER="minimart_user"
   $env:DB_PASSWORD="your-password"
   $env:DB_NAME="minimart"
   npm start
   ```

5. Open `http://localhost:8080`.

The application creates the `products`, `orders`, and `order_items` tables and inserts demo products on first startup. The database user needs permission to create tables and insert rows.

## 2. Build and run with Docker

Build the image:

```bash
docker build -t minimart:1.0 .
```

Run it (replace the values with your database details):

```bash
docker run --name minimart \
  -p 8080:8080 \
  -e DB_HOST=your-rds-endpoint.amazonaws.com \
  -e DB_PORT=3306 \
  -e DB_USER=minimart_user \
  -e DB_PASSWORD='your-password' \
  -e DB_NAME=minimart \
  minimart:1.0
```

Open `http://localhost:8080`.

The container must be able to reach the MySQL server over TCP port 3306. For local testing, you can point it to a reachable MySQL host. Do not use `localhost` for the database host from inside a container unless MySQL is running in that same container.

## 3. Push the image to Amazon ECR

Create an ECR repository in the same AWS Region where you plan to use it:

```bash
aws ecr create-repository --repository-name minimart --region ap-south-1
```

Authenticate Docker to ECR (replace `<AWS_ACCOUNT_ID>` with your account ID):

```bash
aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com
```

Build, tag and push:

```bash
docker build -t minimart:1.0 .
docker tag minimart:1.0 <AWS_ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/minimart:1.0
docker push <AWS_ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/minimart:1.0
```

The AWS identity used for these commands needs ECR permissions, such as the appropriate push permissions.

## 4. Deploy with Elastic Beanstalk Docker platform

For the container route:

1. Create an Elastic Beanstalk application.
2. Create an environment using a Docker platform supported by Elastic Beanstalk.
3. Configure the environment to use the ECR image. Follow the current Elastic Beanstalk Docker platform deployment format for the selected platform version.
4. Configure these environment properties in Elastic Beanstalk:

   - `DB_HOST`
   - `DB_PORT`
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `PORT=8080`

5. Ensure the EC2 instance profile has permission to pull from the ECR repository.
6. Ensure the database security group allows inbound MySQL traffic from the application instance security group on port `3306`.
7. Ensure the application environment can reach the RDS endpoint.

**Important:** ECR stores the container image; it does not run the application. Elastic Beanstalk/EC2 runs the image. The EC2 instance role needs ECR pull access.

## 5. Database networking checklist

- RDS and the Elastic Beanstalk EC2 instance must have network connectivity.
- Prefer placing RDS in private subnets.
- The RDS security group should allow inbound TCP `3306` from the Elastic Beanstalk instance security group, not from `0.0.0.0/0`.
- Do not put database passwords in source code or commit `.env`.
- Use a dedicated database user with only the permissions required by this demo.

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/products` | List products |
| POST | `/api/orders` | Create a sample order |

Example order request:

```json
{
  "customerName": "Alex Morgan",
  "customerEmail": "alex@example.com",
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 3, "quantity": 1 }
  ]
}
```

## Troubleshooting

- **Container exits at startup:** Check the container logs and verify all `DB_*` environment variables.
- **Cannot connect to MySQL:** Check RDS status, endpoint, port, credentials, subnet routing and security-group rules.
- **ECR image pull fails:** Check the EC2 instance profile permissions and the ECR repository Region.
- **Products do not load:** Open `/health`, inspect the application logs, and verify database connectivity.
- **Images do not appear:** Product photos use externally hosted Unsplash image URLs and require outbound internet access from the user's browser.

## Clean up to avoid AWS charges

When finished, delete the Elastic Beanstalk environment, RDS instance, ECR image/repository and any separately created networking resources you no longer need. Check for retained snapshots and other billable resources.
