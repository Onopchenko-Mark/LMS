import { Select, Builder, By, until } from "selenium-webdriver";
import "chromedriver";

/**
 * start the test:
 * need latest chrome version installed (as of current testing, version 134)
 * 1. reset the test database "npm run db:reset:test" (in server dir; drops MONGO_URI_TEST)
 * 2. run server "npm run integration"        (in server dir)                             (remember npm install before)
 * 3. run client "npm run dev"                (in client dir)                             (remember npm install before)
 * 4. run integration "npm run integration"   (in the tests/integration directory)        (remember npm install before)
 * 5. terminate server and client
 * Whether this script is kept is decided in Phase 2.
 *
 * IMPORTANT NOTE: due to caching issues(?), if the test hangs initially, you have to manually click some elements to refresh. (ANNOUNCEMENTS)
 */

// initalize
let driver = await new Builder().forBrowser("chrome").build(); // initialize chrome driver
await driver.manage().window().maximize(); // maximize the browser window for consistency
// run simple tests
await signupTest("simple", "simple@integrationtest.com", "simple@integrationtest.com");
await createCourseTest(
  "simpletitle1",
  "simpledescription1",
  0,
  "Public",
  "Beginner",
  true,
  ["reqA, reqB, reqC"]
);
await publishCourseTest(1, 1, "simpletitle1");
await editPublicCourseTest(
  1,
  "simpletitle1edited",
  "simpledescription1edited",
  123,
  "Public",
  "Advanced",
  false
);
await addAnncounementPublicCourseTest(
  1,
  "simpleannouncement1",
  "simplecontent1"
);
await signoutTest("simple");
// run basic tests
await signupTest("user1", "user1@integrationtest.com", "user1@integrationtest.com");
await signoutTest("user1");
await signupTest("user2", "user2@integrationtest.com", "user2@integrationtest.com");
await signoutTest("user2");
await signupTest("user3", "user3@integrationtest.com", "user3@integrationtest.com");
await signoutTest("user3");
await loginTest("user1@integrationtest.com", "user1@integrationtest.com");
await updateUserInformationTest(
  "user1",
  "user1edited",
  "user1edited@integrationtest.com",
  "user1aboutme",
  "user1edited@integrationtest.com"
);
await signoutTest("user1edited");
await loginTest("user2@integrationtest.com", "user2@integrationtest.com");
await updateUserInformationTest(
  "user2",
  "user2edited",
  "user2edited@integrationtest.com",
  "user2aboutme",
  "user2edited@integrationtest.com"
);
await signoutTest("user2edited");
await loginTest("user3@integrationtest.com", "user3@integrationtest.com");
// run course tests
await createCourseTest(
  "title1",
  "description1",
  100,
  "Public",
  "Beginner",
  true,
  ["req1, req2, req3"]
);
await createCourseTest(
  "title2",
  "description2",
  0,
  "Public",
  "Intermediate",
  false,
  ["req4, req5, req6"]
);
await createCourseTest(
  "title3",
  "description3",
  999,
  "Private",
  "Advanced",
  false,
  ["req7, req8, req9, req10"]
);
await publishCourseTest(1, 1, "title1");
await publishCourseTest(1, 2, "title2");
await draftPublicCourseTest(1, 1, "title1");
await draftPublicCourseTest(1, 2, "title2");
await publishCourseTest(1, 1, "title1");
await publishCourseTest(1, 2, "title2");
await archivePublicCourseTest(1, 1, "title1");
await archivePublicCourseTest(1, 2, "title2");
await unarchiveCourseTest(1, 1, "title1");
await unarchiveCourseTest(1, 2, "title2");
await publishCourseTest(1, 1, "title1");
await publishCourseTest(1, 2, "title2");
await editPublicCourseTest(
  1,
  "title1edited",
  "description1edited",
  123,
  "Public",
  "Advanced",
  false
);
await editPublicCourseTest(
  2,
  "title2edited",
  "description2edited",
  888,
  "Public",
  "Intermediate",
  false
);
// run announcement tests
await addAnncounementPublicCourseTest(1, "announcement1", "content1");
await addAnncounementPublicCourseTest(2, "announcement2", "content2");
//TODO: run document tests, course explore page after modules get implemented

// clean up
setTimeout(cleanup, 3000);

async function signupTest(username, email, password) {
  try {
    // navigate to website
    await driver.get("http://localhost:3000/");
    let signupButton = await driver.wait(
      until.elementLocated(By.xpath("/html/body/nav/button")),
      10000
    );
    await signupButton.click();
    // jump to /signup
    await driver.wait(until.elementLocated(By.id("username")), 10000);
    // username
    let usernameElement = await driver.findElement(By.id("username"));
    await usernameElement.sendKeys(username);
    // email
    let emailElement = await driver.findElement(By.id("email"));
    await emailElement.sendKeys(email);
    // password
    let passwordElement = await driver.findElement(By.id("password"));
    await passwordElement.sendKeys(password);
    // sign up
    let signupElement = await driver.findElement(
      By.xpath("/html/body/div[1]/form/div[2]/button[1]")
    );
    await signupElement.click();
    // jump to home page after login
    await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/div/div[2]")),
      1000
    );
  } catch (error) {
    console.error(error);
    console.log("signup " + username + " ❌");
    return;
  }
  console.log("signup " + username + " ✅");
}

async function signoutTest(username) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let usernameElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/div/div[2]")),
      10000
    );
    if ((await usernameElement.getAttribute("innerHTML")) != username) {
      console.log("signout " + username + " ❌");
      return;
    }
    // settings
    let settingsButton = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/button")),
      10000
    );
    await settingsButton.click();
    // signout
    let signoutButton = await driver.wait(
      until.elementLocated(
        By.xpath("/html/body/div[1]/div/div[1]/div[1]/button[1]")
      ),
      10000
    );
    await signoutButton.click();
    // check if login element exists
    await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/form/div[2]/button")),
      10000
    );
  } catch (error) {
    console.error(error);
    console.log("signout " + username + " ❌");
    return;
  }
  console.log("signout " + username + " ✅");
}

async function loginTest(email, password) {
  try {
    // navigate to login page
    await driver.get("http://localhost:3000/");
    let loginElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/nav/a")),
      10000
    );
    await loginElement.click();
    // email
    let emailElement = await driver.wait(
      until.elementLocated(By.id("email")),
      10000
    );
    await emailElement.sendKeys(email);
    // password
    let passwordElement = await driver.findElement(By.id("password"));
    await passwordElement.sendKeys(password);
    // login
    let loginButton = await driver.findElement(
      By.xpath("/html/body/div[1]/form/div[2]/button[1]")
    );
    await loginButton.click();
    //check if settings element exists
    await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/button")),
      10000
    );
  } catch (error) {
    console.error(error);
    console.log("login " + email + " ❌");
    return;
  }
  console.log("login " + email + " ✅");
}
//TODO: maybe mock avatar change?
async function updateUserInformationTest(
  username,
  newUsername,
  email,
  aboutme,
  password
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let usernameElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/div/div[2]")),
      10000
    );
    if ((await usernameElement.getAttribute("innerHTML")) != username) {
      console.log("update user information " + username + " ❌");
      return;
    }
    // settings
    let settingsButton = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/button")),
      10000
    );
    await settingsButton.click();
    // username
    usernameElement = await driver.findElement(By.id("name"));
    await usernameElement.sendKeys(newUsername);
    // email
    let emailElement = await driver.findElement(By.id("email"));
    await emailElement.sendKeys(email);
    // aboutme
    let aboutmeElement = await driver.findElement(By.id("about"));
    await aboutmeElement.sendKeys(aboutme);
    // password
    let passwordElement = await driver.findElement(By.id("password"));
    await passwordElement.sendKeys(password);
    // update
    let updateButton = await driver.findElement(
      By.xpath("/html/body/div[1]/div/div[2]/button")
    );
    await updateButton.click();
    // navigate to home page
    await driver.get("http://localhost:3000/");
    //check if username is updated
    usernameElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[1]/div/div[2]")),
      10000
    );
    if ((await usernameElement.getAttribute("innerHTML")) != newUsername) {
      console.log("update user information " + username + " ❌?");
      return;
    }
  } catch (error) {
    console.error(error);
    console.log("update user information " + username + " ❌");
    return;
  }
  console.log(
    "update user information " + username + " updated to " + newUsername + " ✅"
  );
}
//TODO:time and date selection not yet implemented
async function createCourseTest(
  title,
  description,
  price,
  visibility,
  difficulty,
  hasTimeLimit,
  prerequisites
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    let createCourseElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/div[2]/div/button")),
      10000
    );
    await createCourseElement.click();
    // create course on course creation page
    // title
    let titleElement = await driver.wait(
      until.elementLocated(By.id("title")),
      10000
    );
    await titleElement.sendKeys(title);
    // description
    let descriptionElement = await driver.findElement(By.id("description"));
    await descriptionElement.sendKeys(description);
    // price
    let priceElement = await driver.findElement(By.id("price"));
    await priceElement.sendKeys(price);
    // visibility
    let visibilitySelection = new Select(
      await driver.findElement(By.id("course_visibility"))
    );
    await visibilitySelection.selectByVisibleText(visibility);
    // difficulty
    let difficultySelection = new Select(
      await driver.findElement(By.id("difficulty"))
    );
    await difficultySelection.selectByVisibleText(difficulty);
    // time limits
    if (hasTimeLimit) {
      let timeLimitElement = await driver.wait(
        until.elementLocated(
          By.xpath("/html/body/main/div/form/div[2]/div[2]/div/div[2]")
        ),
        10000
      );
      await timeLimitElement.click();
    }
    // prerequisites
    if (prerequisites != undefined) {
      for (let i = 0; i < prerequisites.length; i++) {
        let prerequisiteNameElement = await driver.findElement(
          By.xpath("/html/body/main/div/form/div[2]/div[3]/div[2]/input")
        );
        await prerequisiteNameElement.sendKeys(prerequisites[i]);
        let prerequisiteSubmitElement = await driver.findElement(
          By.xpath("/html/body/main/div/form/div[2]/div[3]/div[2]/button")
        );
        await prerequisiteSubmitElement.click();
      }
    }
    // create course material
    let createCourseMaterialButton = await driver.findElement(
      By.xpath("/html/body/main/div/form/button")
    );
    await createCourseMaterialButton.click();
  } catch (error) {
    console.error(error);
    console.log("create course " + title + " ❌");
    return;
  }
  console.log("create course " + title + " ✅");
}

async function publishCourseTest(courseIndex, courseIndexUpdated, courseTitle) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[2]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //publish the course
    let publishCourseElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/button")),
      10000
    );
    await publishCourseElement.click();
    //compare text
    let titleElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndexUpdated +
            "]/div/div/div[2]/h3"
        )
      ),
      10000
    );
    if ((await titleElement.getAttribute("innerHTML")) != courseTitle) {
      console.log("publish course " + courseTitle + " ❌");
      return;
    }
  } catch (error) {
    console.log(error);
    console.log("publish course " + courseTitle + " ❌");
    return;
  }
  console.log("publish course " + courseTitle + " ✅");
}

async function draftPublicCourseTest(
  courseIndex,
  courseIndexUpdated,
  courseTitle
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //publish the course
    let publishDraftCourseElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/div[2]/button[1]")),
      10000
    );
    await publishDraftCourseElement.click();
    //compare text
    let titleElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[2]/div/div[" +
            courseIndexUpdated +
            "]/div/div/div[2]/h3"
        )
      ),
      10000
    );
    if ((await titleElement.getAttribute("innerHTML")) != courseTitle) {
      console.log("draft course " + courseTitle + " ❌");
      return;
    }
  } catch (error) {
    console.log(error);
    console.log("draft course " + courseTitle + " ❌");
    return;
  }
  console.log("draft course " + courseTitle + " ✅");
}

async function archivePublicCourseTest(
  courseIndex,
  courseIndexUpdated,
  courseTitle
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //archive the course
    let archiveDraftCourseElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/div[2]/button[2]")),
      10000
    );
    await archiveDraftCourseElement.click();
    //compare text
    let titleElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[3]/div/div[" +
            courseIndexUpdated +
            "]/div/div/div[2]/h3"
        )
      ),
      10000
    );
    if ((await titleElement.getAttribute("innerHTML")) != courseTitle) {
      console.log("archive course " + courseTitle + " ❌");
      return;
    }
  } catch (error) {
    console.log(error);
    console.log("archive course " + courseTitle + " ❌");
    return;
  }
  console.log("archive course " + courseTitle + " ✅");
}

async function unarchiveCourseTest(
  courseIndex,
  courseIndexUpdated,
  courseTitle
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[3]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //draft the course
    let draftCourseElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/button")),
      10000
    );
    await draftCourseElement.click();
    //compare text
    let titleElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[2]/div/div[" +
            courseIndexUpdated +
            "]/div/div/div[2]/h3"
        )
      ),
      10000
    );
    if ((await titleElement.getAttribute("innerHTML")) != courseTitle) {
      console.log("unarchive course " + courseTitle + " ❌");
      return;
    }
  } catch (error) {
    console.log(error);
    console.log("unarchive course " + courseTitle + " ❌");
    return;
  }
  console.log("unarchive course " + courseTitle + " ✅");
}

async function editPublicCourseTest(
  courseIndex,
  newTitle,
  description,
  price,
  visibility,
  difficulty,
  hasTimeLimit
) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //go to details section
    let detailsElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/main/div[1]/div[1]")),
      10000
    );
    await detailsElement.click();
    await driver.wait(
      until.elementLocated(
        By.xpath("/html/body/div[2]/main/main/form/button")
      ),
      10000
    );
    // update course on course edit page
    // title
    let titleElement = await driver.wait(
      until.elementLocated(By.id("title")),
      10000
    );
    await titleElement.clear();
    await titleElement.sendKeys(newTitle);
    // description
    let descriptionElement = await driver.findElement(By.id("description"));
    await descriptionElement.clear();
    await descriptionElement.sendKeys(description);
    // price
    let priceElement = await driver.findElement(By.id("price"));
    await priceElement.clear();
    await priceElement.sendKeys(price);
    // visibility
    let visibilitySelection = new Select(
      await driver.findElement(By.id("course_visibility"))
    );
    await visibilitySelection.selectByVisibleText(visibility);
    // difficulty
    let difficultySelection = new Select(
      await driver.findElement(By.id("difficulty"))
    );
    await difficultySelection.selectByVisibleText(difficulty);
    // time limits
    if (hasTimeLimit) {
      let timeLimitElement = await driver.wait(
        until.elementLocated(
          By.xpath(
            "/html/body/div[2]/main/div[2]/main/form/div[2]/div[2]/div/div[2]"
          )
        ),
        10000
      );
      await timeLimitElement.click();
    }
    // confirm edit
    let confirmEditButton = await driver.findElement(
      By.xpath("/html/body/div[2]/main/main/form/button")
    );
    await confirmEditButton.click();
    // navigate to home page
    await driver.get("http://localhost:3000/");
    dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //compare text
    titleElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndex +
            "]/div/div/div[2]/h3"
        )
      ),
      10000
    );
    if ((await titleElement.getAttribute("innerHTML")) != newTitle) {
      console.log("edit course " + newTitle + " ❌");
      return;
    }
  } catch (error) {
    console.log(error);
    console.log("edit course " + newTitle + " ❌");
    return;
  }
  console.log("edit course " + newTitle + " ✅");
}

async function addAnncounementPublicCourseTest(courseIndex, title, content) {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
    let courseManagementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/div[2]")),
      10000
    );
    await courseManagementElement.click();
    //enter the selected course
    let enterCourseElement = await driver.wait(
      until.elementLocated(
        By.xpath(
          "/html/body/div[2]/div[1]/div/div[" +
            courseIndex +
            "]/div/div/div[4]/a"
        )
      ),
      10000
    );
    await enterCourseElement.click();
    //go to announcement section
    let announcementElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/main/div[1]/div[3]")),
      10000
    );
    await announcementElement.click();
    //announcement text
    let announcementButton = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[2]/main/div[2]/div[1]")),
      10000
    );
    try {
      await announcementButton.click();
    } catch (error) {
      announcementButton = await driver.wait(
        until.elementLocated(By.xpath("/html/body/div[2]/main/div[2]/div[1]")),
        10000
      );
      await announcementButton.click();
    }
    // make new announcement
    // title
    let titleElement = await driver.wait(
      until.elementLocated(By.id("title")),
      10000
    );
    await titleElement.sendKeys(title);
    // content
    let contentElement = await driver.findElement(By.id("content"));
    await contentElement.sendKeys(content);
    // add annoucnement
    let addAnnouncementButton = await driver.findElement(
      By.xpath("/html/body/div[2]/main/div[2]/div[1]/div/button[2]")
    );
    await addAnnouncementButton.click();
    // check if announcement is published
    await driver.wait(
      until.elementLocated(
        By.xpath("/html/body/div[2]/main/div[2]/div[2]/div/div/div")
      ),
      10000
    );
  } catch (error) {
    console.log(error);
    console.log("add announcement course " + courseIndex + " ❌");
    return;
  }
  console.log("add announcement course " + courseIndex + " ✅");
}

async function test() {
  try {
    // navigate to home page
    await driver.get("http://localhost:3000/");
    let dropdownElement = await driver.wait(
      until.elementLocated(By.xpath("/html/body/div[1]/div[2]/nav")),
      10000
    );
    await dropdownElement.click();
  } catch (error) {
    console.error(error);
    console.log("login " + email + " ❌");
    return;
  }
  console.log("login " + email + " ✅");
}

async function cleanup() {
  await driver.quit(); // close the browser
}
