/*Create all the tables once before all the tests and tear everything down once after all the tests. If you need data such as pre-existing admin users, create them once before all tests, and clear them once after all the tests. For anything in between, assuming CRUD, i follow this approach

To test creating a resource, create it inside the test and delete it at the end

To test updating a resource, create it inside the test , update it as part of the test and the delete it

To test deleting a resource, create it inside the test, delete it as part of the test

To test reading a resource, create it inside the test, read it as part of the test and delete it
*/

import { disconnectFromDatabase, dropDatabase } from "../db/dbConfig.js";
import "dotenv/config";
import "mocha";
import { expect } from "chai";
import { app } from "../server.js";
import { request } from "chai-http";

//maintain sessions across tests
let agents = [request.agent(app), request.agent(app)];

before(async () => {});
after(async () => {});

/**
 * basic router
 */
describe("user register tests", async () => {
  it("register user1", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ username: "user1", email: "user1@test.com", password: "user1" })
      .then(async (res) => {
        expect(res.body.username).to.equal("user1");
      });
  });

  it("register user2", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ username: "user2", email: "user2@test.com", password: "user2" })
      .then(async (res) => {
        expect(res.body.username).to.equal("user2");
      });
  });

  it("register user fail missing email and password", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ username: "userfail" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail missing username and email", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ password: "userfail" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail missing username and password", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ email: "userfail@test.com" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail missing password", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ username: "userfail", email: "userfail@test.com" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail missing email", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ username: "userfail", password: "userfail" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail missing username", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({ email: "userfail@test.com", password: "userfail" })
      .then(async (res) => {
        expect(res.body.message).to.equal("Missing required fields");
      });
  });

  it("register user fail invalid email", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({
        username: "userfail",
        email: "userfailattest.com",
        password: "userfail",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal("Invalid email format.");
      });
  });

  it("register user fail user exists", async () => {
    await request
      .agent(app)
      .post("/api/signup")
      .send({
        username: "userfail",
        email: "user1@test.com",
        password: "userfail",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal(
          "User with that email/username already exists"
        );
      });
  });
});

describe("user signin tests", async () => {
  it("signin user1", async () => {
    await agents[0]
      .post("/api/signin")
      .send({ email: "user1@test.com", password: "user1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.email).to.equal("user1@test.com");
        await agents[0].get("/api/auth/status").then(async (res) => {
          expect(res.body.authenticated).to.equal(true);
        });
      });
  });

  it("signin user2", async () => {
    await agents[1]
      .post("/api/signin")
      .send({ email: "user2@test.com", password: "user2" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.email).to.equal("user2@test.com");
        await agents[0].get("/api/auth/status").then(async (res) => {
          expect(res.body.authenticated).to.equal(true);
        });
      });
  });

  it("signin user missing email", async () => {
    await request
      .agent(app)
      .post("/api/signin")
      .send({
        password: "userfail",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal("Invalid credentials");
      });
  });

  it("signin user missing password", async () => {
    await request
      .agent(app)
      .post("/api/signin")
      .send({
        email: "user1@test.com",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal("Invalid credentials");
      });
  });

  it("signin user invalid email", async () => {
    await request
      .agent(app)
      .post("/api/signin")
      .send({
        email: "user1attest.com",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal("Invalid credentials");
      });
  });

  it("signin user invalid credentials", async () => {
    await request
      .agent(app)
      .post("/api/signin")
      .send({
        email: "user1@test.com",
        password: "userfail",
      })
      .then(async (res) => {
        expect(res.body.message).to.equal("Invalid credentials");
      });
  });
});

describe("user signout tests", async () => {
  it("signout everything", async () => {
    let agent1 = request.agent(app);
    await agent1.get("/api/signout").then(async (res) => {
      expect(res.status).to.equal(200);
      expect(res.body.message).to.equal("Successfully signed out.");
      await agent1.get("/api/auth/status").then(async (res) => {
        expect(res.body.authenticated).to.equal(false);
      });
    });
  });

  it("signout user1 after signing in", async () => {
    let agent1 = request.agent(app);
    await agent1
      .post("/api/signin")
      .send({ email: "user1@test.com", password: "user1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.email).to.equal("user1@test.com");
        await agent1.get("/api/auth/status").then(async (res) => {
          expect(res.body.authenticated).to.equal(true);
        });
      });
    await agent1.get("/api/signout").then(async (res) => {
      expect(res.status).to.equal(200);
      expect(res.body.message).to.equal("Successfully signed out.");
      await agent1.get("/api/auth/status").then(async (res) => {
        expect(res.body.authenticated).to.equal(false);
      });
    });
  });
});

describe("update user profile tests", async () => {
  it("update username only", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ name: "newuser1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.message).to.equal("Profile updated successfully!");
        await agents[0].get("/api/session").then(async (res) => {
          expect(res.body.user.username).to.equal("newuser1");
        });
      });
  });

  it("update email only", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ email: "newuser1@test.com" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.message).to.equal("Profile updated successfully!");
        await agents[0].get("/api/session").then(async (res) => {
          expect(res.body.user.email).to.equal("newuser1@test.com");
        });
      });
  });

  it("update about only", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ about: "new about me!" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.message).to.equal("Profile updated successfully!");
        await agents[0].get("/api/session").then(async (res) => {
          expect(res.body.user.about).to.equal("new about me!");
        });
      });
  });

  it("update password only", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ password: "newuser1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.message).to.equal("Profile updated successfully!");
      });
    await agents[0]
      .post("/api/signin")
      .send({ email: "newuser1@test.com", password: "newuser1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.email).to.equal("newuser1@test.com");
        await agents[0].get("/api/auth/status").then(async (res) => {
          expect(res.body.authenticated).to.equal(true);
        });
      });
  });

  it("restore user1", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({
        about: "new about me!",
        email: "user1@test.com",
        password: "user1",
      })
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(res.body.message).to.equal("Profile updated successfully!");
        await agents[0].get("/api/session").then(async (res) => {
          expect(res.body.user.about).to.equal("new about me!");
        });
      });
  });

  it("update email fail", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ email: "user2@test.com" })
      .then(async (res) => {
        expect(res.status).to.equal(409);
        expect(res.body.message).to.equal(
          "User with that email/username already exists"
        );
      });
  });

  it("update username fail", async () => {
    await agents[0]
      .patch("/api/users/me")
      .send({ name: "user2" })
      .then(async (res) => {
        expect(res.status).to.equal(409);
        expect(res.body.message).to.equal(
          "User with that email/username already exists"
        );
      });
  });
});

describe("test code editor", async () => {
  it("update code", async () => {
    await agents[0]
      .post("/api/save-code")
      .send({ language: "language1", code: "code1" })
      .then(async (res) => {
        expect(res.status).to.equal(200);
      });
  });

  it("update code fail not authenticated", async () => {
    it("update code", async () => {
      await request
        .agent(app)
        .post("/api/save-code")
        .send({ code: "code1" })
        .then(async (res) => {
          expect(res.status).to.equal(404);
          expect(res.body.message).to.equal("User not found.");
        });
    });
  });
});

/**
 * course router
 */
describe("user post course tests", async () => {
  it("user create course", async () => {
    await agents[0]
      .post("/api/courses/")
      .send({
        title: "title1",
        description: "description1",
        visibility: "Public",
        status: "Published",
      })
      .then(async (res) => {
        expect(res.status).to.equal(201);
      });
    await agents[0]
      .post("/api/courses/")
      .send({
        title: "title2",
        description: "description2",
        visibility: "Private",
        status: "Published",
      })
      .then(async (res) => {
        expect(res.status).to.equal(201);
      });
    await agents[0]
      .post("/api/courses/")
      .send({
        title: "title3",
        description: "description3",
        visibility: "Public",
        status: "Published",
      })
      .then(async (res) => {
        expect(res.status).to.equal(201);
      });
  });

  it("user create course fail duplicate title", async () => {
    await agents[0]
      .post("/api/courses/")
      .send({
        title: "title1",
        description: "description1",
        visibility: "Public",
      })
      .then(async (res) => {
        expect(res.status).to.equal(400);
        expect(res.body.message).to.equal(
          "Course with this title already exists"
        );
      });
  });

  it("user create course no description", async () => {
    await agents[0]
      .post("/api/courses/")
      .send({ title: "title?", visibility: "Public" })
      .then(async (res) => {
        expect(res.status).to.equal(201);
      });
  });

  it("user create course fail unauthorized", async () => {
    await request
      .agent(app)
      .post("/api/courses/")
      .send({ title: "title?", visibility: "Public" })
      .then(async (res) => {
        expect(res.status).to.equal(401);
        expect(res.body.message).to.equal("Unauthorized: Please sign in.");
      });
  });
});

describe("user get managing courses tests", async () => {
  it("get user1 courses", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      courses.forEach((course) => {
        expect(course._id).to.not.equal(undefined);
      });
    });
  });

  it("get user2 with zero courses", async () => {
    await agents[1].get("/api/courses/managing").then(async (res) => {
      expect(res.body).to.deep.equal([]);
    });
  });

  it("get user courses fail unauthorized", async () => {
    await request
      .agent(app)
      .get("/api/courses/managing")
      .then(async (res) => {
        expect(res.status).to.equal(401);
        expect(res.body.message).to.equal("Unauthorized: Please sign in.");
      });
  });
});

describe("user update courses tests", async () => {
  it("update user1 courses", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      await agents[0]
        .put("/api/courses/" + courses[0]._id)
        .send({ visibility: "Public" })
        .then(async (res) => {
          expect(res.status).to.equal(200);
        });
    });
  });

  // it("update user1 courses fail status", async () => {
  //   await agents[0].get("/api/courses/managing").then(async (res) => {
  //     expect(res.status).to.equal(200);
  //     let courses = res.body;
  //     await agents[0]
  //       .put("/api/courses/" + courses[0]._id)
  //       .send({ visibility: "unknown" })
  //       .then(async (res) => {
  //         expect(res.status).to.equal(500);
  //       });
  //   });
  // });

  it("update non existent course fail", async () => {
    await agents[0]
      .put("/api/courses/17cb4c27783821d9764a1c2d")
      .send({ visibility: "Public" })
      .then(async (res) => {
        expect(res.status).to.equal(404);
        expect(res.body.message).to.equal("Course not found");
      });
  });
});

describe("user get public courses tests", async () => {
  it("user get public courses", async () => {
    await agents[0].get("/api/courses/public").then(async (res) => {
      expect(res.status).to.equal(200);
      expect(Array.isArray(res.body)).to.equal(true);
    });
  });

  it("unregistered user get public courses", async () => {
    await request
      .agent(app)
      .get("/api/courses/public")
      .then(async (res) => {
        expect(res.status).to.equal(200);
        expect(Array.isArray(res.body)).to.equal(true);
      });
  });
});

describe("user get courses by id tests", async () => {
  //TODO "Error getting course: MissingSchemaError: Schema hasn't been registered for model "Module"."
  // it("user get course", async () => {
  //     await agents[0]
  //         .get("/api/courses/managing")
  //         .then(async (res) => {
  //             expect(res.status).to.equal(200);
  //             let courses = res.body;
  //             await agents[0]
  //                 .get("/api/courses/" + courses[0]._id)
  //                 .then(async (res) => {
  //                     expect(res.status).to.equal(404);
  //                     expect(res.body.message).to.equal("Course not found");
  //                 });
  //         });
  // });

  it("user get nonexistent course", async () => {
    await agents[0]
      .get("/api/courses/17cb4c27783821d9764a1c2d")
      .then(async (res) => {
        expect(res.status).to.equal(404);
        expect(res.body.message).to.equal("Course not found");
      });
  });
});

describe("user delete courses tests", async () => {
  it("user delete course3", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      await agents[0]
        .delete("/api/courses/" + courses[2]._id)
        .then(async (res) => {
          expect(res.status).to.equal(204);
        });
      await agents[0]
        .get("/api/courses/" + courses[2]._id)
        .then(async (res) => {
          expect(res.status).to.equal(404);
          expect(res.body.message).to.equal("Course not found");
        });
    });
  });

  it("user delete non existent course", async () => {
    await agents[0]
      .delete("/api/courses/17cb4c27783821d9764a1c2d")
      .then(async (res) => {
        expect(res.status).to.equal(404);
        expect(res.body.message).to.equal("Course not found");
      });
  });

  it("unauthorized user delete course", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      await request
        .agent(app)
        .delete("/api/courses/" + courses[0]._id)
        .then(async (res) => {
          expect(res.status).to.equal(403);
          expect(res.body.message).to.equal(
            "You are not authorized to delete this course"
          );
        });
    });
  });
});
describe("user add students to courses tests", async () => {
  it("user1 add user2 to course1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await agents[0]
          .post("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(200);
            expect(res.body.students[0]._id).to.equal(user2Id);
          });
      });
    });
  });

  it("user1 add user2 to course1 fail duplicate", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await agents[0]
          .post("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(400);
            expect(res.body.message).to.equal(
              "Student already enrolled in this course."
            );
          });
      });
    });
  });

  it("user1 add user2 to non existent course fail", async () => {
    await agents[1].get("/api/session").then(async (res) => {
      let user2Id = res.body.user._id;
      await agents[0]
        .post("/api/courses/17cb4c27783821d9764a1c2d/students")
        .send({ studentId: user2Id })
        .then(async (res) => {
          expect(res.status).to.equal(404);
          expect(res.body.message).to.equal("Course not found");
        });
    });
  });

  it("unauthorized user add user2 to course fail", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await request
          .agent(app)
          .post("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(403);
            expect(res.body.message).to.equal(
              "You are not authorized to modify this course"
            );
          });
      });
    });
  });

  it("user1 add non existent user to course fail", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[0]
        .post("/api/courses/" + courseId + "/students")
        .send({ studentId: "17cb4c27783821d9764a1c2d" })
        .then(async (res) => {
          expect(res.status).to.equal(400);
          expect(res.body.message).to.equal("Invalid user.");
        });
    });
  });
});

describe("user remove students from courses tests", async () => {
  it("user1 remove user2 from course1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await agents[0]
          .delete("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(200);
            expect(res.body.students.length).to.equal(0);
          });
      });
    });
  });

  it("user1 remove user2 from course1 fail not enrolled", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await agents[0]
          .delete("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(400);
            expect(res.body.message).to.equal(
              "Student is not enrolled in this course."
            );
          });
      });
    });
  });

  it("user1 remove user2 from non existent course fail", async () => {
    await agents[1].get("/api/session").then(async (res) => {
      let user2Id = res.body.user._id;
      await agents[0]
        .delete("/api/courses/17cb4c27783821d9764a1c2d/students")
        .send({ studentId: user2Id })
        .then(async (res) => {
          expect(res.status).to.equal(404);
          expect(res.body.message).to.equal("Course not found");
        });
    });
  });

  it("unauthorized user remove user2 from course fail", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[1].get("/api/session").then(async (res) => {
        let user2Id = res.body.user._id;
        await request
          .agent(app)
          .delete("/api/courses/" + courseId + "/students")
          .send({ studentId: user2Id })
          .then(async (res) => {
            expect(res.status).to.equal(403);
            expect(res.body.message).to.equal(
              "You are not authorized to modify this course"
            );
          });
      });
    });
  });

  it("user1 remove non existent user from course fail", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[0]._id;
      await agents[0]
        .delete("/api/courses/" + courseId + "/students")
        .send({ studentId: "17cb4c27783821d9764a1c2d" })
        .then(async (res) => {
          expect(res.status).to.equal(400);
          expect(res.body.message).to.equal(
            "Student is not enrolled in this course."
          );
        });
    });
  });
});

describe("user join public courses tests", async () => {
  it("user2 join public course1", async () => {
    await request
      .agent(app)
      .get("/api/courses/public")
      .then(async (res) => {
        expect(res.status).to.equal(200);
        let courses = res.body;
        let courseId = courses[0]._id;
        await agents[1]
          .post("/api/courses/" + courseId + "/join")
          .then(async (res) => {
            expect(res.status).to.equal(200);
            expect(res.body.course.students.length).to.equal(1);
          });
      });
  });

  it("user2 join public course1 fail already enrolled", async () => {
    await request
      .agent(app)
      .get("/api/courses/public")
      .then(async (res) => {
        expect(res.status).to.equal(200);
        let courses = res.body;
        let courseId = courses[0]._id;
        await agents[1]
          .post("/api/courses/" + courseId + "/join")
          .then(async (res) => {
            expect(res.status).to.equal(409);
            expect(res.body.message).to.equal(
              "You cannot join this course as you are already enrolled or you are the instructor."
            );
          });
      });
  });

  it("user1 join public course1 fail is instructor", async () => {
    await request
      .agent(app)
      .get("/api/courses/public")
      .then(async (res) => {
        expect(res.status).to.equal(200);
        let courses = res.body;
        let courseId = courses[0]._id;
        await agents[0]
          .post("/api/courses/" + courseId + "/join")
          .then(async (res) => {
            expect(res.status).to.equal(409);
            expect(res.body.message).to.equal(
              "You cannot join this course as you are already enrolled or you are the instructor."
            );
          });
      });
  });

  it("unauthorized user join public course1 fail", async () => {
    await request
      .agent(app)
      .get("/api/courses/public")
      .then(async (res) => {
        expect(res.status).to.equal(200);
        let courses = res.body;
        let courseId = courses[0]._id;
        await request
          .agent(app)
          .post("/api/courses/" + courseId + "/join")
          .then(async (res) => {
            expect(res.status).to.equal(401);
            expect(res.body.message).to.equal(
              "Unauthorized: Please sign in to join a course."
            );
          });
      });
  });

  it("user2 join non existent course fail", async () => {
    await agents[1]
      .post("/api/courses/17cb4c27783821d9764a1c2d/join")
      .then(async (res) => {
        expect(res.status).to.equal(404);
        expect(res.body.message).to.equal("Course not found.");
      });
  });

  it("user2 join private course2 fail", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let courseId = courses[1]._id;
      await agents[1]
        .post("/api/courses/" + courseId + "/join")
        .then(async (res) => {
          expect(res.status).to.equal(400);
          expect(res.body.message).to.equal(
            "This course is not public and cannot be joined directly."
          );
        });
    });
  });
});

describe("user get enrolled courses tests", async () => {
  it("user2 get enrolled courses", async () => {
    await agents[1].get("/api/courses/enrolled").then(async (res) => {
      expect(res.status).to.equal(200);
      expect(Array.isArray(res.body)).to.equal(true);
      expect(res.body.length).to.equal(1);
    });
  });

  it("user1 get enrolled courses", async () => {
    await agents[0].get("/api/courses/enrolled").then(async (res) => {
      expect(res.body).to.deep.equal([]);
    });
  });

  it("unauthorized user get enrolled courses fail", async () => {
    await request
      .agent(app)
      .get("/api/courses/enrolled")
      .then(async (res) => {
        expect(res.status).to.equal(401);
        expect(res.body.message).to.equal("Unauthorized: Please sign in.");
      });
  });
});

/**
 * announcement router
 */
describe("test announcement", async () => {
  it("user1 create announcement1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .post("/api/announcements/" + course1Id)
        .send({ title: "title1", content: "content1" })
        .then(async (res) => {
          expect(res.status).to.equal(201);
          expect(res.body.message).to.equal("Created announcement");
        });
    });
  });
  it("user1 create announcement2", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .post("/api/announcements/" + course1Id)
        .send({ title: "title2", content: "content2" })
        .then(async (res) => {
          expect(res.status).to.equal(201);
          expect(res.body.message).to.equal("Created announcement");
        });
    });
  });
  it("user1 get all announcements", async () => {
    await agents[0].get("/api/announcements").then(async (res) => {
      expect(res.status).to.equal(200);
      let body = res.body;
      expect(Object.values(body)[0][0].title).to.equal("title1");
      expect(Object.values(body)[0][1].title).to.equal("title2");
    });
  });
  it("user1 get announcements for course1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .get("/api/announcements/all/" + course1Id)
        .then(async (res) => {
          expect(res.status).to.equal(200);
          let body = res.body;
          expect(body[0].title).to.equal("title1");
          expect(body[1].title).to.equal("title2");
        });
    });
  });
  it("user1 get announcement1 by id", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .get("/api/announcements/all/" + course1Id)
        .then(async (res) => {
          expect(res.status).to.equal(200);
          let body = res.body;
          let announcement1Id = body[0]._id;
          await agents[0]
            .get("/api/announcements/" + announcement1Id)
            .then(async (res) => {
              expect(res.status).to.equal(200);
              expect(res.body.title).to.equal("title1");
            });
        });
    });
  });
  it("user1 edit announcement1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .get("/api/announcements/all/" + course1Id)
        .then(async (res) => {
          expect(res.status).to.equal(200);
          let body = res.body;
          let announcement1Id = body[0]._id;
          await agents[0]
            .patch("/api/announcements/" + announcement1Id)
            .send({ title: "editedtitle1", content: "editedcontent1" })
            .then(async (res) => {
              expect(res.status).to.equal(200);
              expect(res.body.title).to.equal("editedtitle1");
            });
        });
    });
  });
  it("user1 delete announcement1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .get("/api/announcements/all/" + course1Id)
        .then(async (res) => {
          expect(res.status).to.equal(200);
          let body = res.body;
          let announcement1Id = body[0]._id;
          await agents[0]
            .delete("/api/announcements/" + announcement1Id)
            .then(async (res) => {
              expect(res.status).to.equal(200);
              expect(res.body.message).to.equal(
                "Announcement deleted successfully"
              );
            });
        });
    });
  });
  it("user1 delete all announcements for course1", async () => {
    await agents[0].get("/api/courses/managing").then(async (res) => {
      expect(res.status).to.equal(200);
      let courses = res.body;
      let course1Id = courses[0]._id;
      await agents[0]
        .delete("/api/announcements/all/" + course1Id)
        .then(async (res) => {
          expect(res.status).to.equal(200);
          expect(res.body.message).to.equal(
            "All announcements deleted successfully"
          );
        });
    });
  });
});
/**
 * assignment router
 */
//TODO yet to be implemented
describe("test assignment", async () => {
  it("user1 create assignment1 for course1", async () => {
    // await agents[0].get("/api/courses/managing").then(async (res) => {
    //   expect(res.status).to.equal(200);
    //   let courses = res.body;
    //   let course1Id = courses[0]._id;
    //   await agents[0]
    //     .post("/api/assignments/" + course1Id)
    //     .send({title: "title1", description: "description1", total: "total"})
    //     .then(async (res) => {
    //       console.log(res.body);
    //       expect(res.status).to.equal(201);
    //       expect(res.body.message).to.equal(
    //         "All announcements deleted successfully"
    //       );
    //     });
    // });
  });
  it("user1 get file for display", async () => {});
  it("user1 get file for download", async () => {});
  it("user1 get assignment1 by id", async () => {});
  it("user1 get all assignments from course1", async () => {});
  it("user1 edit assignment1", async () => {});
  it("user1 replace files in assignment1", async () => {});
  it("user1 delete file by id from assignment1", async () => {});
  it("user1 delete assignment1", async () => {});
  it("user1 delete all assignments from course1", async () => {});
  it("user2 submit for assignment1 ", async () => {});
  it("user1 get all submissions for assignment1", async () => {});
  it("user1 give feedback to a submission for assignment1", async () => {});
  it("user1 delete submissions for assignment1", async () => {});
});
/**
 * document router
 */
describe("test document", async () => {
  it("each course automatically creates one and only one document", async () => {});
});
/**
 * clean up
 */
describe("test signout", async () => {
  it("signout user1", async () => {
    await agents[0].get("/api/signout").then(async (res) => {
      expect(res.body.message).to.equal("Successfully signed out.");
    });
    await agents[0].get("/api/session").then(async (res) => {
      expect(res.body.error).to.equal("User in not authenticated");
    });
  });

  it("signout user2", async () => {
    await agents[1].get("/api/signout").then(async (res) => {
      expect(res.body.message).to.equal("Successfully signed out.");
    });
    await agents[1].get("/api/session").then(async (res) => {
      expect(res.body.error).to.equal("User in not authenticated");
    });
  });
});

describe("test cleanup", async () => {
  it("delete database", async () => {
    await dropDatabase();
    await disconnectFromDatabase();
  });

  it("close agents", async () => {
    agents[0].close();
    agents[1].close();
  });
});
