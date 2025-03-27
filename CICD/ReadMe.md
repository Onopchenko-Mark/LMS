## The following are the worflow explainations, which also describe the systems design

### **_Continuous Integration_**

1. All the codes are available on GitHub: https://github.com/UTSC-CSCC01-Software-Engineering-I/term-group-project-c01w25-project-lms.git
2. All the tagged images with correct versions are on Docker Hub Repository: https://hub.docker.com/repository/docker/alex241728/term-group-project-c01w25-project-lms/tags

To create docker images,

1. Create docker files for both frontend and backend
   1. Folder /client/Dockerfile
   2. Folder /backend/Dockerfile
2. Run the docker file in both frontend and backend to get the local images
   1. “frontend”
   2. “backend”
3. Tag the docker images
   1. docker tag frontend alex241728/term-group-project-c01w25-project-lms:frontend-latest
   2. docker tag backend alex241728/term-group-project-c01w25-project-lms:backend-latest
4. Push the docker images
   1. docker push alex241728/term-group-project-c01w25-project-lms:frontend-latest
   2. docker push alex241728/term-group-project-c01w25-project-lms:backend-latest

### **_Continuous Deployment_**

To deploy the docker images on the Google Console Virtual Machine,

1. In the virtual machine, pull the latest backend and frontend images from the Docker Hub Repository.
2. Create a docker compose to build and run two docker images.
3. Adjust the firewalls of the virtual machine to allow ports 3000 and 8080\.
4. Then other users are able to access the website outside.
   1. Backend URL: 34.45.190.47:8080
   2. Frontend URL: 34.45.190.47:3000

To set up the automatic testing on GitHub, create two actions in the folder .github/workflows.  
They run the unit tests of backend and frontend we write automatically after something is pushed into main.
