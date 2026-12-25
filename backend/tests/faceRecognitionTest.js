/**
 * Automatic Face Recognition & Conversation Gist Recall Integration Tests
 *
 * Verifies:
 *  - Explicit consent enforcement on POST /api/persons/:personId/enroll-face
 *  - 192-d normalized face embedding matching via POST /api/persons/recognize-face
 *  - Conversation gist & memoryReminder returned on recognized encounter
 *  - Borderline similarity returns status = "uncertain" (never silently guesses)
 *  - Unknown face returns status = "unrecognized"
 *  - Strict per-user isolation (User B never matches or modifies User A's face profiles)
 *  - Revoking face data via DELETE /api/persons/:personId/face wipes embeddings
 *  - Raw faceEmbeddings vectors are never leaked in client JSON responses
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.SMRITI_AUTO_START = 'false';
process.env.JWT_SECRET = 'test-smriti-face-secret-key';

const { app } = require('../server');

function request(serverPort, method, urlPath, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: serverPort,
        path: urlPath,
        method,
        agent: false,
        headers
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsed = raw;
          try { parsed = JSON.parse(raw); } catch {}
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function makeUnitVector(dim, weights) {
  const vec = new Array(dim).fill(0);
  for (const [idx, val] of Object.entries(weights)) {
    vec[Number(idx)] = val;
  }
  const norm = Math.sqrt(vec.reduce((sum, x) => sum + x * x, 0));
  return vec.map((x) => x / norm);
}

async function run() {
  const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smriti-face-test-'));
  let mongod = null;
  let server = null;

  try {
    mongod = await MongoMemoryServer.create({
      instance: { dbName: 'smriti_face_test', dbPath: dbDir, storageEngine: 'wiredTiger' }
    });
    await mongoose.connect(mongod.getUri(), { dbName: 'smriti_face_test' });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    // 1. Register two isolated elderly users (A & B)
    const regA = await request(port, 'POST', '/api/auth/patient/signup', {
      body: {
        name: 'Lakshmi Devi',
        age: 72,
        pin: '4321',
        phoneNumber: '9880011101',
        preferredLanguage: 'en'
      }
    });
    assert.equal(regA.status, 201);
    const tokenA = regA.body.token;

    const regB = await request(port, 'POST', '/api/auth/patient/signup', {
      body: {
        name: 'Raghav Rao',
        age: 76,
        pin: '5678',
        phoneNumber: '9880022202',
        preferredLanguage: 'en'
      }
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.body.token;

    // 2. Create person profile for Ramesh (without initial face)
    const createPerson = await request(port, 'POST', '/api/persons', {
      token: tokenA,
      body: {
        name: 'Ramesh',
        relationship: 'Nephew',
        location: 'Bengaluru',
        occupation: 'Engineer'
      }
    });
    assert.equal(createPerson.status, 201);
    const personId = createPerson.body.person._id;
    assert.equal(createPerson.body.person.faceEmbeddings, undefined, 'Raw embeddings must never be returned');

    // Add a conversation associated with Ramesh so a conversation gist exists
    const convRes = await request(port, 'POST', '/api/conversations', {
      token: tokenA,
      body: {
        personId,
        recordingConsentGiven: true,
        transcript: 'Ramesh visited me and promised to help set up my new blood pressure monitor next week.'
      }
    });
    assert.equal(convRes.status, 201);

    // 3. Explicit consent required when enrolling face
    const faceRamesh = makeUnitVector(192, { 0: 1.0, 5: 0.4, 17: 0.25 });
    const rejectedEnroll = await request(port, 'POST', `/api/persons/${personId}/enroll-face`, {
      token: tokenA,
      body: {
        embedding: faceRamesh,
        faceRecognitionConsent: false
      }
    });
    assert.equal(rejectedEnroll.status, 400);

    // Enroll face with explicit consent
    const okEnroll = await request(port, 'POST', `/api/persons/${personId}/enroll-face`, {
      token: tokenA,
      body: {
        embedding: faceRamesh,
        faceRecognitionConsent: true
      }
    });
    assert.equal(okEnroll.status, 200);
    assert.equal(okEnroll.body.person.faceRecognitionConsent, true);
    assert.equal(okEnroll.body.person.faceSampleCount, 1);
    assert.equal(okEnroll.body.person.faceEmbeddings, undefined, 'Raw embeddings must be stripped from response');

    // 4. Subsequent scan with slightly noisy same-person embedding -> MATCHED with conversation gist
    const noisyRamesh = makeUnitVector(192, { 0: 0.96, 5: 0.42, 17: 0.22, 33: 0.08 });
    const matchRes = await request(port, 'POST', '/api/persons/recognize-face', {
      token: tokenA,
      body: { embedding: noisyRamesh }
    });
    assert.equal(matchRes.status, 200);
    assert.equal(matchRes.body.matchStatus, 'matched');
    assert.equal(matchRes.body.person._id, personId);
    assert.equal(matchRes.body.person.name, 'Ramesh');
    assert.ok(matchRes.body.confidence >= 0.68, `Expected match confidence >= 0.68, got ${matchRes.body.confidence}`);
    const reminderLower = matchRes.body.memoryReminder.toLowerCase();
    assert.ok(
      matchRes.body.memoryReminder.includes('Ramesh') &&
      (reminderLower.includes('you previously mentioned') || reminderLower.includes('last conversation gist')),
      `Expected natural reminder with conversation memory/gist, got: ${matchRes.body.memoryReminder}`
    );
    assert.ok(Array.isArray(matchRes.body.recentConversations) && matchRes.body.recentConversations.length >= 1);

    // 5. Borderline similarity (~0.60) -> UNCERTAIN confirmation prompt
    // Construct vector with cosine similarity ~0.60 to faceRamesh
    const orthogonal = makeUnitVector(192, { 1: 1.0 });
    const alpha = 0.60;
    const beta = Math.sqrt(1 - alpha * alpha);
    const borderline = faceRamesh.map((v, idx) => alpha * v + beta * orthogonal[idx]);
    const uncertainRes = await request(port, 'POST', '/api/persons/recognize-face', {
      token: tokenA,
      body: { embedding: borderline }
    });
    assert.equal(uncertainRes.status, 200);
    assert.equal(uncertainRes.body.matchStatus, 'uncertain');
    assert.ok(Array.isArray(uncertainRes.body.candidates) && uncertainRes.body.candidates.length >= 1);
    assert.equal(uncertainRes.body.candidates[0].person._id, personId);

    // 6. Completely different person -> UNRECOGNIZED
    const stranger = makeUnitVector(192, { 50: 1.0, 99: -0.7 });
    const unknownRes = await request(port, 'POST', '/api/persons/recognize-face', {
      token: tokenA,
      body: { embedding: stranger }
    });
    assert.equal(unknownRes.status, 200);
    assert.equal(unknownRes.body.matchStatus, 'unrecognized');

    // 7. Strict cross-user isolation: User B scanning Ramesh's exact vector must NOT see User A's person
    const crossRecognize = await request(port, 'POST', '/api/persons/recognize-face', {
      token: tokenB,
      body: { embedding: faceRamesh }
    });
    assert.equal(crossRecognize.status, 200);
    assert.equal(crossRecognize.body.matchStatus, 'unrecognized');

    const crossEnroll = await request(port, 'POST', `/api/persons/${personId}/enroll-face`, {
      token: tokenB,
      body: { embedding: faceRamesh, faceRecognitionConsent: true }
    });
    assert.ok([403, 404].includes(crossEnroll.status));

    const crossDelete = await request(port, 'DELETE', `/api/persons/${personId}/face`, {
      token: tokenB
    });
    assert.ok([403, 404].includes(crossDelete.status));

    // 8. Revoking face data removes embeddings & stops recognition
    const revokeRes = await request(port, 'DELETE', `/api/persons/${personId}/face`, {
      token: tokenA
    });
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.body.person.faceRecognitionConsent, false);
    assert.equal(revokeRes.body.person.faceSampleCount, 0);

    const afterRevoke = await request(port, 'POST', '/api/persons/recognize-face', {
      token: tokenA,
      body: { embedding: faceRamesh }
    });
    assert.equal(afterRevoke.status, 200);
    assert.equal(afterRevoke.body.matchStatus, 'unrecognized');

    console.log('✅ PASS | Face Recognition consent, matching, gist recall, uncertain boundary, isolation & revocation');
  } finally {
    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    fs.rmSync(dbDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('❌ Face recognition integration test failed:', err);
  process.exit(1);
});
