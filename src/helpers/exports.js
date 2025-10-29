const fs = require('fs');
const path = require('path');
const {
    EXPORTED_TESTS_DIR,
    EXPORTED_TESTS_DATA_DIR,
    PYTHAGORA_METADATA_DIR,
    METADATA_FILENAME,
    EXPORT_METADATA_FILENAME,
    SRC_TO_ROOT
} = require("@pythagora.io/js-code-processing").common;
const { updateMetadata } = require("../utils/common");
const { convertOldTestForGPT } = require("../utils/legacy");
const {
    testExported,
    testExportStartedLog
} = require("../utils/cmdPrint");
const {getApiConfig} = require("./api");
const _ = require('lodash');
const args = require('../utils/getArgs.js');
const {API} = require("@pythagora.io/js-code-processing");

async function createDefaultFiles(generatedTests) {
    if (!fs.existsSync('jest.config.js')) {
        fs.copyFileSync(path.join(__dirname, '../templates/jest-config.js'), './jest.config.js');
    }

    if (!fs.existsSync(`./${EXPORTED_TESTS_DIR}/jest-global-setup.js`)) {
        fs.copyFileSync(path.join(__dirname, '../templates/jest-global-setup.js'), `./${EXPORTED_TESTS_DIR}/global-setup.js`);
    }

    // Auth file generation removed - tests will run without authentication
}

// Authentication configuration removed - tests will run without auth setup

function configurePrepareDbFile() {
    // TODO
}

function cleanupDataFolder() {
    const pythagoraTestsFolderPath = path.resolve(args.pythagora_root, EXPORTED_TESTS_DIR);
    const dataFolderPath = path.resolve(args.pythagora_root, EXPORTED_TESTS_DATA_DIR);

    try {
        // Read the files in the ./pythagora_tests/data folder
        const files = fs.readdirSync(dataFolderPath);

        files.forEach((file) => {
            const filePathInPythagoraTests = path.join(pythagoraTestsFolderPath, file.replace('.json', '.test.js'));

            // Check if the file exists in the pythagora_tests folder
            if (!fs.existsSync(filePathInPythagoraTests)) {
                // File doesn't exist in the pythagora_tests folder, so delete it from the data folder
                const filePathInData = path.join(dataFolderPath, file);
                fs.unlinkSync(filePathInData);
            }
        });
    } catch (err) {
        // console.error('Error deleting files from the data folder:', err);
    }
}

async function exportTest(originalTest, exportsMetadata) {
    const { apiUrl, apiKey, apiKeyType } = getApiConfig();
    const Api = new API(apiUrl, apiKey, apiKeyType);

    testExportStartedLog();
    let test = convertOldTestForGPT(originalTest);
    let jestTest = await Api.getJestTest(test);
    let testName = await Api.getJestTestName(jestTest, Object.values(exportsMetadata).map(obj => obj.testName));
    if (!jestTest && !testName) return console.error('There was issue with getting GPT response. Make sure you have access to GPT4 with your API key.');

    fs.writeFileSync(`./${EXPORTED_TESTS_DATA_DIR}/${testName.replace('.test.js', '.json')}`, JSON.stringify(test.mongoQueries, null, 2));
    fs.writeFileSync(`./${EXPORTED_TESTS_DIR}/${testName}`, jestTest.replace(test.testId, testName));

    testExported(testName);
    saveExportJson(exportsMetadata, originalTest, testName);

}

function testExists(exportsMetadata, testId) {
    return !!exportsMetadata[testId] && exportsMetadata[testId].testName && fs.existsSync(`./${EXPORTED_TESTS_DIR}/${exportsMetadata[testId].testName}`)
}

function saveExportJson(exportsMetadata, test, testName) {
    exportsMetadata[test.id] = {
        endpoint: test.endpoint,
        testName
    };
    fs.writeFileSync(path.resolve(args.pythagora_root, PYTHAGORA_METADATA_DIR, EXPORT_METADATA_FILENAME), JSON.stringify(exportsMetadata));
}

module.exports = {
    createDefaultFiles,
    cleanupDataFolder,
    exportTest,
    testExists,
    saveExportJson
};
