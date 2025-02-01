

# @UTSC-CSCC01-Software-Engineering/LMS
A learning management system like Quercus, but better.

## Motivation
- **Current systems like Quercus have usability issues to both the educators and students, such as poor grade tracking, limited engagement tools, and complicated managing of assignments. Often this leads to an improper use of functions and more frustrations.**
- **Our project aims to deliver an intuitive and comprehensive system for efficient course management, student collaboration, and seamless communication.** 
- **Core functionalities include course creation and management, assignment submissions with deadline tracking, accurate grade tracking, personal study notes for students, and tools to assist educators and teaching assistants in their administrative tasks.** 

## Installation
Git and Nodejs are required for this project.

Download [Git][git-link] and [Nodejs][nodejs-link].

Clone the repo using git:
```javacript
git clone https://github.com/UTSC-CSCC01-Software-Engineering-I/term-group-project-c01w25-project-lms.git
```
### Frontend:
Navigate to /frontend
```javacript
cd frontend
```
Install npm
```javacript
npm install
```
Start the development mode of frontend
```javacript
npm run dev
```
Build the frontend for production (compile)
```javacript
npm run build
```
Start the production mode of frontend
```javacript
npm start
```
### Backend:
Navigate to /server
```javacript
cd server
```
Install npm
```javacript
npm install
```
Start the backend application.
```javacript
npm start
```
You are ready to go!

## Contribution
The project follows the Git Flow model designs.

- **<u>main</u>** branch contains the production-ready codes, containing the latest stable release. All the well-tested **<u>release</u>** branches should be merged into the **<u>main</u>** branch.
- **<u>develop</u>** branch is a staging area for the next release, containing all the feature branches that are going to be merged. All the well-tested **<u>Feature #i</u>** branches should be merged into the **<u>develop</u>** branch.
- **<u>feature #i</u>** branch is for adding individual new features. After individual testing of new features, they should be merged into **<u>develop</u>** branch for further testing. For tracking purposes, we will not delete the branches after merging.
- **<u>release</u>** branch is created after the **<u>develop</u>** branch is ready for a new release. It allows final adjustments and bug fixes before merging into the **<u>main</u>** branch.
- **<u>hotifx</u>** branch is created to address a critical bug in the **<u>main</u>** branch. It should be merged back into both **<u>main</u>** and **<u>develop</u>**.

New issues in the tab **<u>Issues</u>** on GitHub can be used to report any bugs in the releases.

Pull Requests can be created in the tab **<u>Pull requests</u>** on GitHub. All the merges must be done through pull requests.

Feel free to do pull requests and contribute to the project!

## Built with
[![TypeScript](https://img.shields.io/badge/typescript-3178c6?style=for-the-badge&logo=typescript&logoColor=ffffff)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/react-23272f?style=for-the-badge&logo=react)](https://reactjs.org/)
[![Tailwind CSS](https://shields.io/badge/tailwind%20css-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=ffffff)](https://tailwindcss.com/)
[![ESLint](https://shields.io/badge/eslint-4b32c3?style=for-the-badge&logo=eslint&logoColor=ffffff)](https://eslint.org/)

## License
This is a course project, code is not for commercial use.

[git-link]:       https://git-scm.com/downloads
[nodejs-link]:       https://nodejs.org/en/download/
