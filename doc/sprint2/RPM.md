# Release Planning Meeting Document

## Release Planning Meeting: LMS

### Date: February 24, 2025

### Team Members (responsibilities haven’t changed):

- Mark (Frontend, UI/UX Design dev)
- Alex (Frontend, dev)
- Vincent (Backend, Server Setup, API Development, Scrum Master)
- Alissa (Backend, Authentication, Security)
- Manfred (Backend, API Routing, Data Structure Organization)

---

### Release Objectives

Detail the primary goals for the sprint 2 release. Each objective should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART).
The following details of SMART can be found in these sections of the document:

- **Specific:** Specific Goals
- **Measurable:** Metric for Measurements
- **Achievable:** Included Features/Excluded Features (if we think we cannot achieve in time)
- **Relevant:** Included Features (this section states the purpose on how this better improves our product)
- **Time-bound:** The objectives/goals are as listed below (with the time-bound being end of sprint 2)

## Specific Goals

- The primary goal for this Iteration 2 is to establish a better foundation on which we can build our core application. We want to speed up the development and completion of features/user stories in comparison to our last sprint. In this sprint, we will be focusing on refining our previous features, and construct our new features using the previous ones as our foundation.

In terms of non-functional goals, we hope to be able to speed up the development process overall. We also concluded that it is essential to have extensive testing, as this will validate our code as we move along with the development, and prevent major bugs in future releases.

For Iteration 2, we are focus on the following features:

- Allow users to update profiles, allowing customizations of their non-unique attributes such as profile images, name and email.
- Have a managing courses page to allow users to view all the courses they’re managing (is an instructor for)
- Have an explore courses page to allow users to join public courses as a student.
- Courses page/dashboard: Have a basic frontpage for a specific course that displays the information of a course, add the ability to also edit course details (if instructor of course)

Depending on the progress of Sprint 2, more features may be added to our workload. In addition to the features mentioned above, we will begin working on the following features:

- Creating Announcements: Have a way to post announcements in a coursepage
- Inside Course page: Modules in course, file uploading e.g. lectures, recordings, etc (for each course we should allow the ability to post these)

## Metric for Measurements

To measure our non-functional goals:

- **Development speed**
  Progress on this goal can be easily measured by viewing the Jira backlog. More user stories being worked on or completed should indicate that we are on a good track.

- **Thorough testing**
  For our backend endpoints, we hope to have at least 1-2 unit tests for crucial endpoints (e.g. creating course).

Some metrics to measure the success of the functional release objectives are:

- **User Profile Updates:**
  Track each existing user who already has a profile can update their details. Test at least 2 times for each user schema attribute
  **Courses Page:**
  Track the ability of creating at least 2 new courses. Similarly to user profiles, track the ability of each individual course having their own page.
  **Explore Courses Page:**
  Track the ability to see at least 6 public courses (if available, otherwise create them)
  **Managing Courses Page:**
  Track the ability to see at least 2 courses the user manages (if available, otherwise create them)

- **Creating Announcements (Post announcements in course page):**
  Track ability of having instructors ability to create at least 2 announcements for a course.

—

### Release Scope

This release will focus on wrapping up features from the previous sprint, and delivering the core functional features of our application which is course management. This would entail allowing instructors to create and manage course content, enabling students to explore offered courses, and others. Additionally, this release should serve as the foundation for our more challenging and niche features to be implemented in future releases.

## Included Features

- **Updated User Profile Functionality:**  
  Description: Allows users to update their profile information (e.g. name, contact details, profile picture).  
  Purpose: To ensure user data is current and accurate, improving personalization and communication within the platform.

- **Courses Frontpage:**  
  Description: A landing page for courses, providing an overview or catalog of available courses. Functionality for instructors to create new course objects and edit existing course details  
  Purpose: To improve course discoverability and provide a central point for users to access and browse course content. To empower instructors to build and manage their course content directly within the platform.
- **Managing Courses Page:**  
  Description: A page where users can view all the courses they are managing (courses that they are instructor for)  
  Purpose: To improve ease of use and accessibility to the courses an instructor would manage.
- **Explore Courses Page:**  
  Description: A page where users can browse and freely join courses that are public to join.  
  Purpose: To improve course discoverability and provide a way for people to join in on public courses.

## Excluded Features

- **Announcement Feature within Courses:**  
  Reasoning: We do not expect to finish this feature unless we have the time. Multiple projects and midterms are causing unexpected delays.
- **File Upload Functionality for Courses:**  
  Reasoning: We do not expect to finish this feature unless we have the time. Multiple projects and midterms are causing unexpected delays.
- **Collaborative coding**  
  Reasoning: Future features we want but will be difficult, so we want to focus on core features first.

- **Assignments/quizzes**  
  Reasoning: We need to complete courses before being able to have this feature

- **Student Enrollment Functionality:**  
  Reasoning: Although important we want to focus on courses and the instructors/TA first
- **Discussion Forums/Interactive Elements within Courses:**  
  Reasoning: It is a of less importance than to course announcement/posts

### Bug Fixes

As of the start of Iteration 2, there are no bug fixes carried over from previous releases. Our focus will be on preventing bugs through initial testing of core functionalities before merging branches. Bug fixing will become more defined in future iterations as we build upon this. For now we will log bugs in Jira as they appear with story points, aiming to fix them during this sprint.

### Non-Functional Requirements

In iteration 2 we would like to also pay close attention to the following:

- Performance: Ensure that basic user registration and login processes stay responsive. So would any course related processes.
- Security: For user login focus on preventing common web vulnerabilities in registration and login forms (e.g., input validation and sanitation). We would also want to prevent the access of certain pages on the frontend by unauthorized users. Also, the backend endpoints should only return minimal required information, only certain data will be supplied if they have authority to (ie instructor can see the students in a course).
- Usability: The frontend should be intuitive and easy to use. We can achieve this also by following the designs we had already made.
- Maintainability: Write clean, well-commented code for all backend and frontend code to allow for easier future development and understanding. We will continue to use version control effectively, to maintain our different features and ensure compatibility.

### Dependencies and Limitations

- **Team Member Availability:** All members have different schedules and obligations outside of this course. Additionally, progress is limited due to upcoming midterms.
- **Dependency:** Frontend development and backend development often need to be up to date with each other to allow for a smooth development.
- **Mitigation:** We will attempt to complete things early in the first week and get things done as soon as we can. We will also have more clear communications between team members who are working together on a certain user story to provide better efficiency.

- **Known Limitation: Time**
- **Limitation:** The initial data structure and architecture for the courses page is a major aspect of the project we want to get done in this sprint. We are hoping to prioritize core features and defer optional ones if time becomes constrained.
- **Acceptance:** For this release, the focus is on core functionality outlined before. We will aim to complete at least 4 user stories that were outlined before. Other features and user stories can be moved forward into the next sprint instead.
