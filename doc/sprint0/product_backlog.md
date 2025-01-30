Format: 1. User Stories
a. Acceptance Criteria

1. As an application user, I want to see several sample courses on the application so that I can be motivated to use the application management system.
   a. Given a new user entering the application, when they scroll down, they can see a few courses enrolled/teach in.

2. As an unregistered user, I want to sign up for an account so that I can use the functionalities on the application.
   a. Given a new user entering the application, when they click the “sign up” button, the webpage navigates to the page for signing up.
   b. Given the new user at “sign up” page, when they enter username, email address, and password as well as clicks the “sign up” button, the account is created and the webpage navigates to the page for logging in.
   c. Given a registered user at “sign up” page, when they enter username, email address, and password as well as clicks the “sign up” button, the webpage creates a message “There exists a user with such a username. Please login.”

3. As a registered user, I want to login my account so that I can continue using the functionalities on the application.
   a. Given a registered user entering the application, when they click the “login” button, the webpage navigates to the page for logging in.
   b. Given a registered user at the “login” page, when they enter username and password, the webpage navigates to the homepage of the user.
   c. Given an unregistered user at the “login” page, when they enter username and password, the webpage creates a message “Cannot find such a user. Please sign up for your account.”

4. As a forgetful user, I want to reset my password if I forget it so that I can continue using the functionalities on the application.
   a. Given a registered user entering the application, when they click the text “forget password?,” the webpage navigates to a page to reset their password.
   b. Given a registered user at the “reset” page, when they input their email address and clicks the “verify” button, an email is sent to their email address to verify their identity.
   c. Given a verified user at the “reset” page, when they input a new password, the application resets their password and they can login the application.

5. As a user logging in the application, I want to edit my avatar, description, email address, etc. so that I can show more about myself on the application.
   a. Given a user at their home page, when they click the “edit button,” they can navigate to the profile page to edit their avatar, description, email address, etc.

6. As an instructor logging the application, I want to create courses so that I can teach the knowledge to my students.
   a. Given an instructor at their homepage, when they click the “create course” button, there is a popup menu for them to create a course.
   b. Given an instructor that has created a course, when they go to the student list in the course page, they can invite students by giving students’ emails.

7. As an instructor logging in the application, I want to edit the basic information of the courses I am teaching so that I can provide comprehensive information for my students.
   a. Given an instructor at their home page, when they click a certain course, the webpage navigates to their course.
   b. Given the instructor at their course page, when they click the “edit information” button, there is a popup menu for them to edit the information.

8. As a student or teaching assistant logging in the application, I want to join the courses so that I can begin learning or instructing.
   a. Given a student receiving the invitation email from the instructor, when they open the link, the application invites them automatically to the course.

9. As a new student logging in the application, I want to explore the courses on the application so that I can begin learning.
   a. Given a student at the home page, when they input text in the search bar, the application provides courses related to such a keyword.

10. As a user of the application, I can delete any courses I am teaching or learning so that I can clear out the outdated courses.
    a. Given an instructor at the page “course I am instructing,” when they click the button to delete one course, there is a popup menu to confirm the deletion.
    b. Given an instructor at the page “course I am instructing,” when they confirm the deletion, the course is deleted.
    c. Given a student at the page “course I am learning,” when they click the button to delete one course, there is a popup menu to confirm the deletion.
    d. Given a student at the page “course I am learning,” when they confirm the deletion, the course is deleted.

11. As a user who is teaching or learning, I hope I can have an editor for programming, texts, embedded images, embedded videos, embedded files, etc. so that I can summarize wonderful notes.
    a. Given a student at the home page, when they click the button to take notes, they can have an editor for texts, programming, embedded images, embedded videos, embedded files, etc.
    b. Given an instructor at the home page, when they click the button to make materials, have an editor for texts, programming, embedded images, embedded videos, embedded files, etc.

12. As an instructor who is holding a course, I want to see a list of students and teaching assistants as well as the number of students and teaching assistants so that I can easily find one specific person.
    a. Given an instructor at the course page, when they click the list of students and teaching assistants, they can see the list, search any name in the list, and the number of total people.

13. As an instructor who is holding a course, I want to create and customize the assignments, quizzes, exams, exercises for students so that the students can access multiple kinds of questions to practice.
    a. Given an instructor at the course page, when they want to create assignments, quizzes, exams, exercises, they can create different kinds of problems, such as free response questions, multiple choice questions, true/false questions, etc.

14. As an instructor, I want to upload course materials so that the students can study and review.
    a. Given an instructor at the course page, when they click the button to upload course materials, they can upload the materials to specific modules.

15. As an instructor, I want to upload videos and audios so that the students can have a visual environment to study.
    a. Given an instructor at the videos/audios page, when they click the button to upload, they can upload the videos/audios successfully.

16. As an instructor, I want all the materials I upload can be modularized so that both students and I can find materials quickly.
    a. Given an instructor at the course page, when they click the dropdown button of any module, they can see all the lessons, materials, assignments, quizzes, etc.

17. As an instructor who is holding a course, I hope to provide feedback on the assignments, quizzes, exams, etc. so that the students can understand their drawbacks.
    a. Given an instructor at the page of course materials, videos, assignments, quizzes, exams, etc., when they click the button to provide feedback, they have an editor to type and post the feedback.

18. As a student who is taking a course, I hope to provide feedback on the course materials, videos, assignments, quizzes, exams, etc. so that I can provide my useful suggestions to help the instructor to improve.
    a. Given a student at the page of assignments, quizzes, exams, etc., when they click the button to get feedback, they can see the feedback provided by the instructor.

19. As an instructor, I want to customize my grading schema so that I can provide unique requirements for my course and fair evaluations for my students.
    a. Given an instructor at the page of one course, when they click the button to create rubric, they can customize the rubric as they like.

20. As an instructor, I want to see some statistical results of the grades of assignments, quizzes, exams, exercises, etc. so that I can understand the overall performances of students.
    a. Given an instructor at the page of one assignment, quiz, exam, or exercise, after grading all the students’ work, they can automatically see the statistical results, including mean, curves, etc., of their assignment, quiz, exam, or exercise.

21. As an instructor, I hope to make announcements to the students so that the students can get the latest information about the course.
    a. Given an instructor at the page of one course, when they click the button to make announcements, they have an editor to type announcements and post.

22. As an instructor, I hope to check attendance so that I can monitor student participation and ensure they are engaging with the course materials.
    a. Given an instructor at the page of one course, when they click the button to check attendance, they get a calendar to show everyday’s student attendance.
