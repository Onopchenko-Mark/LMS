# Release Planning Meeting Document

## Release Planning Meeting: LMS

### Date: March 25, 2025

### Team Members (responsibilities haven’t changed):

- Mark (Frontend, UI/UX Design dev)
- Alex (Frontend, dev, deployment)
- Vincent (Backend, API Development, Scrum Master)
- Alissa (Backend, Authentication, Security)
- Manfred (Backend, Testing, Data Structure Organization)

---

### Release Objectives

Detail the primary goals for the sprint 4 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).
The following details of SMART can be found in these sections of the document:

- **Specific:** Specific Goals
- **Measurable:** Metric for Measurements
- **Achievable:** Included Features/Excluded Features (if we think we cannot achieve in time)
- **Relevant:** Included Features (this section states the purpose on how this better improves our product)
- **Time-bound:** The objectives/goals are as listed below (with the time-bound being end of sprint 4)

## Specific Goals

- The primary goal for this Iteration 4 is to try and clear out the user stories that we still have in the backlog. This is our last sprint and we are hoping to be able to wrap it up and have ample time to prepare it for deployment this sprint. This sprint will not introduce too many complicated features as we did in the last sprint but will slow down to ensure we meet our goals.
  In terms of non-functional goals, please refer to the NFR document.

For Iteration 4, we are focus on the following features:

- **Deployment:** This is the main thing we NEED to get done by the end of the sprint. We have to figure out the best place to deploy to, how it works, and have a link to the VM ready for submission.
- **Course Modules:** Last sprint we were able to accomplish creating the modules. However users should also be able to view the files on the modules. Instructors should also be able to modify their modules or delete them as they like.
- **Assignments:** have a place for instructors to be able to post their assignments with the files and details. They should also have the ability to edit and delete them. Students should also be able to view and submit their assignments before the deadline.
- **Coding Exercises:** The last big feature that we want to implement and have ready for deployment as well. We want to have a place where instructors can edit, run, and save their code. This is an extension of the modules and should allow for instructors to post starter code and tester code. On the student view side, this should be an area where students can also interact with the code themselves the same way.

Depending on the progress of Sprint 4, we will adjust accordingly to ensure we finish on time. Some of these features are clearly CRUD based and are not as important to the project as suggested by the professor of CSCC01. Deployment and ensuring there are no bugs are of most importance.

## Metric for Measurements

To measure our non-functional goals we have a separate NFR document, however we will reiterate the following:

- **Development speed**
  Progress on this goal can be easily measured by viewing the Jira backlog. More user stories being worked on or completed should indicate that we are on a good track.

- **Thorough testing**
  For our backend endpoints, we hope to have at least 1-2 unit tests for each crucial endpoint (e.g. creating announcements).

Some metrics to measure the success of the functional release objectives are:

- **Deployment:**

  - Track the accessibility of the site on a browser
  - Have the backend running on the VM
  - Have the frontend running on the VM
  - Have the frontend, backend, and database be able to communicate on the VM

- **Course Modules:**

  - Track the ability to add at least 2 files per module, and have them viewable
  - Track the ability to edit each attribute of a module at least 3 times, correctly (meaning it shouldn’t violate constraints for the attribute)
  - Track the ability to delete at least two modules (at least one with files)

- **Assignments:**

  - Track the ability to edit and delete at least 3 assignments.
  - Track the ability to create, edit and delete at least 3 assignments.
  - Track the the ability to add at least 2 different files to an assignments

- **Coding Exercises:**
  - Track the ability for an instructor to be able to upload the starter and tester code files for at least 2 coding exercises (create coding exercise)
  - Track the ability to edit and run the code exercises at least 3 times
  - Track the ability to be able to create at least 2 other coding exercises on more than 1 module

—

### Release Scope

This release will focus on delivering the core functional features of our application, which is a course management platform. This includes allowing instructors to create and manage course content, enabling students to explore offered courses, and providing collaborative tools. Additionally, this release should serve as the foundation for our more challenging or smaller features to be implemented in the final release. Ideally these are the features we have working flawlessly and are ready for presentation.

## Included Features

- **Deployment**

  - Description: Deploy our site to a VM and have it accessible
  - Purpose: It is required and important to make it accessible

- **Course Modules**

  - Description: Enables instructors to edit, and delete announcements. Also allows them to view the uploaded files
  - Purpose: To facilitate effective communication between instructors and students.

- **Assignments**
  - Description: Provides instructors with the ability to create, edit, and delete Assignments.
  - Purpose: To organize Assignment materials to improve content discoverability and learning.
- **Coding Exercises**
  - Description: A new place to work on coding problems provided by the instructor, directly on the application
  - Purpose: To allow for a seamless integration and place to work.

## Excluded Features

- **N/a:**  
  Reasoning: We have implemented all the features we set out to implement and have outlined in our User Stories. It is also the end of the sprints we have left, so we are not adding more.

### Bug Fixes

As of the start of Iteration 4, there are no bug fixes carried over from previous releases. Our focus will be on preventing bugs through initial testing of core functionalities before merging branches. We will continue to log bugs in Jira as they appear with story points, aiming to fix them during this sprint. We will ensure more thorough tests with unit tests and integration testing

### Non-Functional Requirements

In iteration 4 we would like to also pay close attention to the following (will better outline in NFR document):

- Usability: The frontend should be intuitive and easy to use. We can achieve this also by following through on the designs we had already made. We will continue to apply this throughout the application.
- Maintainability: Write clean, well-commented code for all backend and frontend code to allow for easier future development and understanding. We will continue to use version control effectively, to maintain our different features and ensure compatibility.

### Dependencies and Limitations

- **Team Member Availability:** All members have different schedules and obligations outside of this course. Additionally, progress is limited due to other course projects.
- **Dependency:** Frontend development and backend development often need to be up to date with each other to allow for a smooth development.
- **Mitigation:** We will attempt to complete things early in the first week and get things done as soon as we can. We will also have more clear communications between team members who are working together on a certain user story to provide better efficiency.

- **Known Limitation: Time**
- **Limitation:** The initial data structure and architecture for the courses page is a major aspect of the project we want to get done in this sprint. We are hoping to prioritize core features and defer optional ones if time becomes constrained.
- **Acceptance:** For this release, the focus is on core functionality outlined before. We will aim to complete at least 4 user stories that were outlined before. Other features and user stories can be moved forward into the next sprint instead.
