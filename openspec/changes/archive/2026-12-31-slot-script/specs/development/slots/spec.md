# development/slots Specification

## Purpose

Lets agent sessions on one machine share the Android phone, the iOS simulators, the native build and the full check from the shell, without messages.

## ADDED Requirements

### Requirement: A slot has one holder at a time

The slot command SHALL give `phone`, `build`, `check` and each configured simulator to at most one claim at a time, also when several sessions ask at the same moment. It SHALL NOT have more simulators taken at once than the configured limit.

#### Scenario: Two sessions ask at once

- **WHEN** two sessions run `take phone` at the same moment
- **THEN** one gets the phone and the other waits until it is given back

#### Scenario: Simulator limit reached

- **WHEN** as many simulators are taken as the limit allows and a session asks for another, free one
- **THEN** it waits until any simulator is given back

#### Scenario: Any simulator of a kind

- **WHEN** a session asks for a kind of which one simulator is taken and one is free
- **THEN** it gets the free one, and the command prints its name and id

#### Scenario: The kind of a simulator one already holds

- **WHEN** a session that holds a simulator asks for that simulator's kind again
- **THEN** it is told that this simulator is its own, and no second one is taken

#### Scenario: Two checks in one session

- **WHEN** two subagents of one session each start `run check -- <command>`
- **THEN** the second command starts after the first has ended

### Requirement: Slots go out in the order they were asked for

A free slot SHALL go to the waiter that asked first among those that still wait and can use it. Repeating a `take` that was cut off SHALL continue at the same place. A waiter whose command no longer runs SHALL NOT hold up the others for longer than 30 seconds.

#### Scenario: Order

- **WHEN** B and then C wait for a slot that A holds, and A gives it back
- **THEN** B gets it, and C gets it after B

#### Scenario: A cut-off wait

- **WHEN** B asked before C, B's command was cut off, and B repeats it before the slot is free
- **THEN** B still gets the slot before C

#### Scenario: A dead waiter

- **WHEN** B asked before C, B's command ended more than 30 seconds ago, and the slot becomes free
- **THEN** C gets it

#### Scenario: A place given up

- **WHEN** a session releases a slot that its `take` still waits for
- **THEN** that `take` ends with an error, and the session does not get the slot later

### Requirement: A quiet holder loses its slot

A slot whose holder has given no sign of life for 15 minutes SHALL go to the next one that asks. A holder SHALL be able to give a single sign of life, to give them for a stated time of at most 30 minutes, and to have them given while a command runs, for at most 20 minutes. In an agent session only `build` SHALL take a stated time, so that an idle session loses every other slot after 15 minutes. A holder that has lost its slot SHALL be told so at its next sign of life.

#### Scenario: Expired slot

- **WHEN** a holder has been quiet for more than 15 minutes and another session asks for the slot
- **THEN** the other session gets it, and the first one's next `keep` fails

#### Scenario: A long check

- **WHEN** `run check -- <command>` runs for 16 minutes while another session waits
- **THEN** the other session gets the slot only after the command has ended, and `run` exits with the command's exit code

#### Scenario: A long build

- **WHEN** a session that holds `build` has `keep build 30` running
- **THEN** the slot stays with it until it is released or the 30 minutes and then 15 quiet ones have passed

#### Scenario: A device kept for minutes

- **WHEN** an agent session that holds the phone, a simulator or `check` runs `keep` with a number of minutes
- **THEN** the command fails and says to repeat `keep` without minutes, while the same command works in a terminal without a session

#### Scenario: A check that hangs

- **WHEN** the command of a `run` has run for 20 minutes, or the session's process no longer exists
- **THEN** the command and what it started are ended, also when they ignore SIGTERM, the slot is free, and `run` says why and exits with 1

#### Scenario: A stopped check

- **WHEN** a `run` is stopped with SIGTERM while its command runs
- **THEN** the command and what it started get the signal, and the slot is free only after all of them have ended

#### Scenario: A check whose command is killed

- **WHEN** something else kills the command of a `run` with a signal, and processes that it started live on
- **THEN** they are ended as well, and the slot is free only after that

#### Scenario: A session that is gone

- **WHEN** a session's process no longer exists while its `take` waits or its `keep` for a number of minutes runs
- **THEN** that `take` or `keep` stops, so that the slot goes to the next one after 15 quiet minutes

### Requirement: Only the holder gives a slot back

`release` SHALL give back a slot, or give up a place in the queue, only for the session that asked for it, and SHALL fail without any change for everyone else.

#### Scenario: Release by another session

- **WHEN** a session releases a slot that another session holds
- **THEN** the command fails, names the holder, and the slot stays taken

### Requirement: Device names stay out of the repo

The simulators' names and ids and their limit SHALL come from a file outside the repo. Without a valid one every command SHALL stop, and name the file and what is wrong with it.

#### Scenario: Missing file

- **WHEN** the file does not exist and a session runs any slot command
- **THEN** the command fails and prints the path and an example of the content

### Requirement: The state can be read

`status` SHALL list every slot with its holder, since when it is held and the last sign of life, and the waiting sessions in their order. It SHALL change nothing.

#### Scenario: Status

- **WHEN** A holds the phone and B waits for it
- **THEN** `status` shows A with the time since it took it, and B as waiting for the phone
