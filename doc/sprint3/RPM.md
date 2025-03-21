# Release Planning Meeting Document

## Release Planning Meeting: LMS

### Date: March 11, 2025

### Team Members (responsibilities haven’t changed):

- Mark (Frontend, UI/UX Design dev)
- Alex (Frontend, dev)
- Vincent (Backend, API Development, Scrum Master)
- Alissa (Backend, Authentication, Security)
- Manfred (Backend, Testing, Data Structure Organization)

---

### Release Objectives

Detail the primary goals for the sprint 3 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).
The following details of SMART can be found in these sections of the document:

- **Specific:** Specific Goals
- **Measurable:** Metric for Measurements
- **Achievable:** Included Features/Excluded Features (if we think we cannot achieve in time)
- **Relevant:** Included Features (this section states the purpose on how this better improves our product)
- **Time-bound:** The objectives/goals are as listed below (with the time-bound being end of sprint 3)

## Specific Goals

- The primary goal for this Iteration 3 is to try and clear out the CRUD user stories that we still have in backlog, we are going to attempt to implement a real-time feature this sprint if possible as well. We want to continue to speed up the development and completion of features/user stories in comparison to our last sprint. In this sprint, we will be focusing on building on top of the foundation of what we currently have and keep it maintainable.
  In terms of non-functional goals, please refer to the NFR document.

For Iteration 3, we are focus on the following features:

- **Course Management**: Have the ability to edit the course information, delete a course, and view a list of students that are enrolled in your course. Note that editing a course should also include changing its status (which is either Archived, Draft, or Published)
- **Course Modules**: Have the ability to create, edit, and delete course modules. These modules serve as a place for an instructor to upload files, create assignments, and provide other material if they so choose to.
- **Creating Announcements**: Have a way to post, edit, and delete announcements in a course page for delivering important information by the instructor only
- **Real Time Course Document Editor**: Have a text editing environment for collaboration between students and instructors. This will be a place for note taking, lecture notes, or other collaborative activities. Users should have the ability to track other users in document editor, and have an intuitive experience to track who is editing and where.

Depending on the progress of Sprint 3, more features may be added to our workload. In addition to the features mentioned above, we will begin working on any features slated for sprint 4 (hopefully to reduce the amount of problems later on)

## Metric for Measurement

To measure our non-functional goals we have a separate NFR document, however we will reiterate the following:

- **Development speed**  
  Progress on this goal can be easily measured by viewing the Jira backlog. More user stories being worked on or completed should indicate that we are on a good track.

- **Thorough testing**  
  For our backend endpoints, we hope to have at least 1-2 unit tests for each crucial endpoint (e.g. creating announcements).

Some metrics to measure the success of the functional release objectives are:

- **Course Management**

  - Track the ability to edit and delete at least 3 courses.
  - Track the ability to create, edit and delete at least 3 modules.
  - Track the the ability to see your courses student list in at least 2 different courses (using different accounts for students)

- **Creating Announcements (Post announcements in course page):**

  - Track ability of having instructors ability to create at least 2 announcements for a course. Having it visible in the announcement page

- **Real Time Course Document Editor:**
  - Track the ability of at least 2 users to simultaneously edit a document without conflicts.
  - Track the ability to see at least one other user editing the document and where they are on the document.
  - Measure the time it takes for changes to propagate to other users in the document (should be nearly instant).
  - Track the ability to access the document if enrolled or instructor of a course

—

## Release Scope

This release will focus on delivering the core functional features of our application, which is a course management platform. This includes allowing instructors to create and manage course content, enabling students to explore offered courses, and providing collaborative tools. Additionally, this release should serve as the foundation for our more challenging or smaller features to be implemented in the final release. Ideally these are the features we have working flawlessly and are ready for presentation.

## Included Features

- **Course Management**
  - Description: Allows instructors to edit course information, delete courses, manage modules, and view student lists.
  - Purpose: To empower instructors to build and manage their course content directly within the platform.
- **Announcement Management**
  - Description: Enables instructors to create, edit, and delete announcements.
  - Purpose: To facilitate effective communication between instructors and students.
- **Module Management**
  - Description: Provides instructors with the ability to create, edit, and delete modules.
  - Purpose: To organize course materials and improve content discoverability.
- **Real-Time Collaborative Document Editor**
  - Description: A collaborative text editing environment for students and instructors, with user tracking and real-time updates.
  - Purpose: To foster collaboration and knowledge sharing.

## Excluded Features

- **Student View for Courses:**  
  Reasoning: We are ensuring that the features we want for the instructor are ready first before displaying them to the student course view, and allowing them to interact with them (for example, modules for assignments).

- **Collaborative coding**  
  Reasoning: Future features we want but will be difficult, so we want to focus on core features first.

- **Assignments/quizzes**  
  Reasoning: We need to complete courses before being able to have this feature

### Bug Fixes

As of the start of Iteration 3, there are no bug fixes carried over from previous releases. Our focus will be on preventing bugs through initial testing of core functionalities before merging branches. We will continue to log bugs in Jira as they appear with story points, aiming to fix them during this sprint. We will ensure more thorough tests with unit tests and integration testing

### Non-Functional Requirements

In iteration 3 we would like to also pay close attention to the following (will better outline in NFR document):

- Performance: Ensure that the program for users flow stays responsive, and aim to fix any slow down in performances
- Security: For user login, focus on preventing common web vulnerabilities in registration and login forms (e.g., input validation and sanitation). We would also want to prevent the access of certain pages on the frontend by unauthorized users. Also, the backend endpoints should only return minimal required information, only certain data will be supplied if they have authority to (ie instructor can see the students in a course).
- Usability: The frontend should be intuitive and easy to use. We can achieve this also by following through on the designs we had already made.
- Maintainability: Write clean, well-commented code for all backend and frontend code to allow for easier future development and understanding. We will continue to use version control effectively, to maintain our different features and ensure compatibility.

### Dependencies and Limitations

- **Team Member Availability:** All members have different schedules and obligations outside of this course. Additionally, progress is limited due to other course projects.
- **Dependency:** Frontend development and backend development often need to be up to date with each other to allow for a smooth development.
- **Mitigation:** We will attempt to complete things early in the first week and get things done as soon as we can. We will also have more clear communications between team members who are working together on a certain user story to provide better efficiency.

- **Known Limitation: Time**
- **Limitation:** The initial data structure and architecture for the courses page is a major aspect of the project we want to get done in this sprint. We are hoping to prioritize core features and defer optional ones if time becomes constrained.
- **Acceptance:** For this release, the focus is on core functionality outlined before. We will aim to complete at least 4 user stories that were outlined before. Other features and user stories can be moved forward into the next sprint instead.
