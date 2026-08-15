# Bug Report

## Bug 1: Pagination skips the first page

### Expected behavior

When requesting:

GET /tasks?page=1&limit=2

the API should return the first two tasks.

Page 2 should return the next set of tasks.

### Actual behavior

The first page skips the first two tasks and starts from the third task.

For three tasks:

- Page 1 returned Task 3 instead of Task 1 and Task 2.
- Page 2 returned an empty array instead of Task 3.

### How it was discovered

I wrote unit tests for `taskService.getPaginated()` and an integration test for `GET /tasks?page=1&limit=2`.

Both tests failed.

The service currently calculates the offset using:

`page * limit`

This treats the page number as zero-based while the API uses one-based page numbers.

### Fix

The offset should be calculated using:

`(page - 1) * limit`

A regression test was added to ensure page 1 returns the first set of tasks.

### Status

Fixed.

---

## Bug 2: Status filtering accepts partial matches

### Expected behavior

Filtering by a status should return tasks whose status exactly matches the requested status.

For example:

`status=progress`

should not match a task with status `in_progress`.

### Actual behavior

The service uses `String.includes()`, so `progress` matches `in_progress`.

### How it was discovered

A unit test passed `progress` as the requested status and expected no results. The test received an `in_progress` task instead.

### Suggested fix

Use an exact equality comparison rather than `includes()`.

### Status

Fixed.

The implementation now uses exact status matching with `===`.

---

## Bug 3: Completing a task changes its priority

### Expected behavior

Completing a task should change its status to `done` and set `completedAt`. Its existing priority should remain unchanged unless explicitly specified otherwise.

### Actual behavior

Completing a task always changes its priority to `medium`.

### How it was discovered

A unit test created a high-priority task, completed it, and verified that its priority remained `high`. The test received `medium`.

### Suggested fix

Preserve the existing priority when creating the completed task object.

### Status

Fixed.

Completing a task now preserves its existing priority.