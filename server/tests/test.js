/*Create all the tables once before all the tests and tear everything down once after all the tests. If you need data such as pre-existing admin users, create them once before all tests, and clear them once after all the tests. For anything in between, assuming CRUD, i follow this approach

To test creating a resource, create it inside the test and delete it at the end

To test updating a resource, create it inside the test , update it as part of the test and the delete it

To test deleting a resource, create it inside the test, delete it as part of the test

To test reading a resource, create it inside the test, read it as part of the test and delete it
*/

import { connectToTestDatabase, disconnectFromTestDatabase } from "../db/dbConfig.js";
import "dotenv/config";
import "mocha";
import { expect } from "chai";
import { app } from "../server.js";
import { request } from 'chai-http';

before(async () => {
    await connectToTestDatabase();
});

after(async () => {
    agent.close();
    await disconnectFromTestDatabase();
});

//maintain session
const agent = request.agent(app)
describe('persist session', () => {
    it('should retrieve user credentials', async () => {
        await agent.post('/api/signin').send({ email: 'test@test.com', password: 'test' }).then(async (res) => {
            expect(res.status).to.equal(200);
            expect(res.body.email).to.equal("test@test.com");
        });

        // await agent.post('/api/signup').send({ username: 'test', email: 'test@test.com', password: 'test' }).then(async (res) => {
        //     console.log(res.body);
        // });
    });
});

describe('test api routes', () => {
    it('test /testapi', () => {
        expect('OK').to.equal('OK');
    });
});

