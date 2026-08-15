const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create()', () => {
    test('should create a task with default values', () => {
      const task = taskService.create({
        title: 'Learn Jest'
      });

      expect(task).toHaveProperty('id');
      expect(task.title).toBe('Learn Jest');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.completedAt).toBeNull();
      expect(task).toHaveProperty('createdAt');
    });

    test('should create a task with custom values', () => {
      const task = taskService.create({
        title: 'Build API',
        description: 'Finish assignment',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2030-01-01T00:00:00.000Z'
      });

      expect(task.title).toBe('Build API');
      expect(task.description).toBe('Finish assignment');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2030-01-01T00:00:00.000Z');
    });
  });

  describe('getAll()', () => {
    test('should return all tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });

      const tasks = taskService.getAll();

      expect(tasks).toHaveLength(2);
      expect(tasks[0].title).toBe('Task 1');
      expect(tasks[1].title).toBe('Task 2');
    });

    test('should return an empty array when there are no tasks', () => {
      expect(taskService.getAll()).toEqual([]);
    });
  });

  describe('findById()', () => {
    test('should find a task by ID', () => {
      const created = taskService.create({
        title: 'Find me'
      });

      const task = taskService.findById(created.id);

      expect(task).toEqual(created);
    });

    test('should return undefined for a nonexistent ID', () => {
      expect(taskService.findById('nonexistent-id')).toBeUndefined();
    });
  });

  describe('getByStatus()', () => {
    test('should return tasks with the requested status', () => {
      taskService.create({
        title: 'Todo task',
        status: 'todo'
      });

      taskService.create({
        title: 'Progress task',
        status: 'in_progress'
      });

      const tasks = taskService.getByStatus('todo');

      expect(tasks).toHaveLength(1);
      expect(tasks[0].status).toBe('todo');
    });

    test('should not return tasks with a different status', () => {
      taskService.create({
        title: 'Progress task',
        status: 'in_progress'
      });

      const tasks = taskService.getByStatus('progress');

      expect(tasks).toHaveLength(0);
    });
  });

  describe('getPaginated()', () => {
    test('should return the first page correctly', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      taskService.create({ title: 'Task 3' });

      const tasks = taskService.getPaginated(1, 2);

      expect(tasks).toHaveLength(2);
      expect(tasks[0].title).toBe('Task 1');
      expect(tasks[1].title).toBe('Task 2');
    });

    test('should return the second page correctly', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      taskService.create({ title: 'Task 3' });

      const tasks = taskService.getPaginated(2, 2);

      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Task 3');
    });
  });

  describe('update()', () => {
    test('should update an existing task', () => {
      const task = taskService.create({
        title: 'Old title',
        priority: 'high'
      });

      const updated = taskService.update(task.id, {
        title: 'New title'
      });

      expect(updated.title).toBe('New title');
      expect(updated.priority).toBe('high');
    });

    test('should return null when task does not exist', () => {
      const result = taskService.update('nonexistent-id', {
        title: 'New title'
      });

      expect(result).toBeNull();
    });
  });

  describe('remove()', () => {
    test('should remove an existing task', () => {
      const task = taskService.create({
        title: 'Delete me'
      });

      const result = taskService.remove(task.id);

      expect(result).toBe(true);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    test('should return false when task does not exist', () => {
      expect(taskService.remove('nonexistent-id')).toBe(false);
    });
  });

  describe('completeTask()', () => {
    test('should mark a task as done', () => {
      const task = taskService.create({
        title: 'Complete me',
        priority: 'high'
      });

      const completed = taskService.completeTask(task.id);

      expect(completed.status).toBe('done');
      expect(completed.completedAt).not.toBeNull();
    });

    test('should return null when task does not exist', () => {
      expect(taskService.completeTask('nonexistent-id')).toBeNull();
    });

    test('should preserve the original priority when completing a task', () => {
      const task = taskService.create({
        title: 'High priority task',
        priority: 'high'
      });

      const completed = taskService.completeTask(task.id);

      expect(completed.priority).toBe('high');
    });
  });

  describe('getStats()', () => {
    test('should return zero counts when there are no tasks', () => {
      expect(taskService.getStats()).toEqual({
        todo: 0,
        in_progress: 0,
        done: 0,
        overdue: 0
      });
    });

    test('should count tasks by status', () => {
      taskService.create({ title: 'Todo 1', status: 'todo' });
      taskService.create({ title: 'Todo 2', status: 'todo' });
      taskService.create({ title: 'Progress', status: 'in_progress' });
      taskService.create({ title: 'Done', status: 'done' });

      expect(taskService.getStats()).toEqual({
        todo: 2,
        in_progress: 1,
        done: 1,
        overdue: 0
      });
    });

    test('should count overdue unfinished tasks', () => {
      taskService.create({
        title: 'Overdue task',
        status: 'todo',
        dueDate: '2020-01-01T00:00:00.000Z'
      });

      expect(taskService.getStats().overdue).toBe(1);
    });

    test('should not count completed overdue tasks', () => {
      taskService.create({
        title: 'Completed overdue task',
        status: 'done',
        dueDate: '2020-01-01T00:00:00.000Z'
      });

      expect(taskService.getStats().overdue).toBe(0);
    });
  });
});