## 1. Fix

- [x] 1.1 Provoke both faults on purpose and see them fail on the old setup: a renewal left over from the test before, and a stream slower than the first upload
- [x] 1.2 Give a client no answers once its test has ended, and each app its own folder and session
- [x] 1.3 Send a line on each stream of the fake sync service
- [x] 1.4 Raise the limits of `expect.poll`, a test and a hook, which a slow database open passes
- [x] 1.5 Let a cleanup that runs late touch only its own test

## 2. Verify

- [x] 2.1 See both provoked faults pass
- [x] 2.2 Run the file under load: 10 of 10 pass at a load of about 20, 24 of 24 at 110 to 126, where eight tests failed in nearly every run before 1.4
