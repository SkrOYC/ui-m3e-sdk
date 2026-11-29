# Actors

## Primary

### Multi-Framework Team

A design-system or product team responsible for several applications built in different frameworks. Their needs win when two design goals conflict. Jobs: JOB-01, JOB-02, JOB-06, JOB-08, JOB-09.

- **Constraints:** existing applications with their own styling, layout, and form tooling; compliance reviews that cite a recognized accessibility standard; a public browser support policy.
- **Context:** evaluates through the Status Table and documentation site, adopts one component at a time, and upgrades deliberately.

## Secondary

### Brand Themer

A designer or design engineer who expresses a brand as a Theme. Job: JOB-03.

- **Constraints:** brand guidelines that fix exact colors; no wish to read or edit component internals; wants to be told, not overruled, when a choice fails a contrast requirement.

### Person Using the Application

The end user of an application built with the library, whatever their input method, language direction, or Device Preferences. Job: JOB-04.

- **Constraints:** can't change how the application was built, so defaults must be right.

## Non-human

### Operating Agent

An AI agent connected to a running application that acts for a person. Job: JOB-05.

- **Constraints:** can use only what components expose; mustn't complete actions the application marks as needing a person.

### Coding Assistant

An AI agent that writes application code with the library for a developer. Jobs: JOB-07, JOB-09.

- **Constraints:** can use only what it reads; documentation for another Release leads it to wrong code.

## Not actors

The browser and device, and the Foundation Library's maintainers, shape outcomes but appear as constraints and capabilities (A7). The interview considered a fidelity reviewer and an outside contributor and didn't adopt them (A6).
