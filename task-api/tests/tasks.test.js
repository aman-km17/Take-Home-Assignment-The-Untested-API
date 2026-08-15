const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('Task API', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('POST /tasks', () => {
    test('should create a new task', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({
          title: 'Learn Supertest',
          description: 'Write API tests',
          priority: 'high'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.title).toBe('Learn Supertest');
      expect(response.body.description).toBe('Write API tests');
      expect(response.body.priority).toBe('high');
      expect(response.body.status).toBe('todo');
      expect(response.body).toHaveProperty('id');
    });

    test('should reject a task without a title', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({
          description: 'No title'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should reject an invalid priority', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({
          title: 'Invalid task',
          priority: 'urgent'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.error).toMatch(/priority/i);
    });
  });

  describe('GET /tasks', () => {
    test('should return all tasks', async () => {
      await request(app)
        .post('/tasks')
        .send({ title: 'Task 1' });

      await request(app)
        .post('/tasks')
        .send({ title: 'Task 2' });

      const response = await request(app)
        .get('/tasks');

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(2);
    });

    test('should filter tasks by status', async () => {
      await request(app)
        .post('/tasks')
        .send({
          title: 'Todo task',
          status: 'todo'
        });

      await request(app)
        .post('/tasks')
        .send({
          title: 'Done task',
          status: 'done'
        });

      const response = await request(app)
        .get('/tasks?status=todo');

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].status).toBe('todo');
    });

    test('should paginate tasks', async () => {
      await request(app)
        .post('/tasks')
        .send({ title: 'Task 1' });

      await request(app)
        .post('/tasks')
        .send({ title: 'Task 2' });

      await request(app)
        .post('/tasks')
        .send({ title: 'Task 3' });

      const response = await request(app)
        .get('/tasks?page=1&limit=2');

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('Task 1');
      expect(response.body[1].title).toBe('Task 2');
    });
  });

  describe('PUT /tasks/:id', () => {
    test('should update an existing task', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Original title'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .put(`/tasks/${id}`)
        .send({
          title: 'Updated title'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.title).toBe('Updated title');
    });

    test('should return 404 for a nonexistent task', async () => {
      const response = await request(app)
        .put('/tasks/nonexistent-id')
        .send({
          title: 'Updated'
        });

      expect(response.statusCode).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('DELETE /tasks/:id', () => {
    test('should delete an existing task', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Delete me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .delete(`/tasks/${id}`);

      expect(response.statusCode).toBe(204);

      const getResponse = await request(app)
        .get('/tasks');

      expect(getResponse.body).toHaveLength(0);
    });

    test('should return 404 when deleting a nonexistent task', async () => {
      const response = await request(app)
        .delete('/tasks/nonexistent-id');

      expect(response.statusCode).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    test('should mark a task as completed', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Complete me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/complete`);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('done');
      expect(response.body.completedAt).not.toBeNull();
    });

    test('should return 404 for a nonexistent task', async () => {
      const response = await request(app)
        .patch('/tasks/nonexistent-id/complete');

      expect(response.statusCode).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('GET /tasks/stats', () => {
    test('should return task statistics', async () => {
      await request(app)
        .post('/tasks')
        .send({
          title: 'Todo task',
          status: 'todo'
        });

      await request(app)
        .post('/tasks')
        .send({
          title: 'Done task',
          status: 'done'
        });

      const response = await request(app)
        .get('/tasks/stats');

      expect(response.statusCode).toBe(200);
      expect(response.body.todo).toBe(1);
      expect(response.body.done).toBe(1);
      expect(response.body.in_progress).toBe(0);
      expect(response.body.overdue).toBe(0);
    });
  });
    describe('PATCH /tasks/:id/assign', () => {
    test('should assign a task to a user', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Assign me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: 'Rohit'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.assignee).toBe('Rohit');
      expect(response.body.id).toBe(id);
    });

    test('should trim whitespace from assignee name', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Assign me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: '  Rohit  '
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.assignee).toBe('Rohit');
    });

    test('should return 400 when assignee is missing', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Assign me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 when assignee is empty', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Assign me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: ''
        });

      expect(response.statusCode).toBe(400);
    });

    test('should return 400 when assignee is not a string', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Assign me'
        });

      const id = createResponse.body.id;

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: 123
        });

      expect(response.statusCode).toBe(400);
    });

    test('should return 404 when task does not exist', async () => {
      const response = await request(app)
        .patch('/tasks/nonexistent-id/assign')
        .send({
          assignee: 'Rohit'
        });

      expect(response.statusCode).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });

    test('should return 400 when task is already assigned', async () => {
      const createResponse = await request(app)
        .post('/tasks')
        .send({
          title: 'Already assigned'
        });

      const id = createResponse.body.id;

      await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: 'Rohit'
        });

      const response = await request(app)
        .patch(`/tasks/${id}/assign`)
        .send({
          assignee: 'Aman'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.error).toBe('Task is already assigned');
    });
  });
});
