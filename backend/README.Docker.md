### Building and running your application

Create a local environment file from the template and set a unique `JWT_SECRET`:

```powershell
Copy-Item .env.example .env
```

Then start the API and MongoDB:

```powershell
docker compose up --build
```

The API will be available at http://localhost:3000. The Compose setup supplies
MongoDB to the API and stores its data in a named volume. Optional Gemini and
Cloudinary integrations stay disabled until their credentials are configured.
The local `.env` file is excluded from the Docker image.

### Deploying your application to the cloud

First, build your image, e.g.: `docker build -t myapp .`. Supply `MONGO_URI` and
`JWT_SECRET` when running the container; do not copy credentials into the image.
If your cloud uses a different CPU architecture than your development
machine (e.g., you are on a Mac M1 and your cloud provider is amd64),
you'll want to build the image for that platform, e.g.:
`docker build --platform=linux/amd64 -t myapp .`.

Then, push it to your registry, e.g. `docker push myregistry.com/myapp`.

Consult Docker's [getting started](https://docs.docker.com/go/get-started-sharing/)
docs for more detail on building and pushing.

### References
* [Docker's Node.js guide](https://docs.docker.com/language/nodejs/)