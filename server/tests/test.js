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

before(async () => { });
after(async () => { });

describe("user register tests", () => {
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

describe("user signin tests", () => {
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

describe("user signout tests", () => {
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

describe("test update user1 profile", () => {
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

    it("update email fail", async () => {
        await agents[0]
            .patch("/api/users/me")
            .send({ email: "user2@test.com" })
            .then(async (res) => {
                expect(res.status).to.equal(409);
                expect(res.body.message).to.equal("User with that email/username already exists");
            });
    });

    it("update username fail", async () => {
        await agents[0]
            .patch("/api/users/me")
            .send({ name: "user2" })
            .then(async (res) => {
                expect(res.status).to.equal(409);
                expect(res.body.message).to.equal("User with that email/username already exists");
            });
    });
});

/*
    clean up
 */

describe("test signout", () => {
    it("signout user1", async () => {
        await agents[0].get("/api/signout").then(async (res) => {
            expect(res.body.message).to.equal("Successfully signed out.");
        });
        await agents[0].get("/api/session").then(async (res) => {
            expect(res.body.error).to.equal("Failed to get user information.");
        });
    });

    it("signout user2", async () => {
        await agents[1].get("/api/signout").then(async (res) => {
            expect(res.body.message).to.equal("Successfully signed out.");
        });
        await agents[1].get("/api/session").then(async (res) => {
            expect(res.body.error).to.equal("Failed to get user information.");
        });
    });
});

describe("test cleanup", () => {
    it("delete database", async () => {
        await dropDatabase();
        await disconnectFromDatabase();
    });

    it("close agents", async () => {
        agents[0].close();
        agents[1].close();
    });
});

