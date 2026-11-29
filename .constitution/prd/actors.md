# Actors

## Primary

### Multi-Framework Team

A design-system or product team responsible for several applications built in different frameworks. Their needs win when two design goals conflict.

- **Goals:** one design language across every application; components that are identical in each framework; gradual adoption into applications that already exist; a clear view of what is finished and what an upgrade will change.
- **Constraints:** existing applications with their own styling, layout and form tooling; compliance reviews that cite a recognized accessibility standard; a public support policy for browsers; little appetite for re-learning a component per framework.
- **Context:** evaluates the library through its Status Table and documentation site, adopts one component at a time, and upgrades deliberately.

## Secondary

### Brand Themer

A designer or design engineer who expresses a brand as a Theme.

- **Goals:** define color from Source Colors or from a fixed palette; set typeface, shape and motion; adjust an individual Component Family; apply the same Theme to every application.
- **Constraints:** brand guidelines that fix exact colors; no wish to read or edit component internals.
- **Needs from the library:** to be told, not overruled, when a choice fails a contrast requirement.

### Person Using the Application

The end user of an application built with the library, including people who use a keyboard only, a screen reader, a switch, magnification, touch, a right-to-left language, or device settings for reduced motion, more contrast, dark scheme, forced colors or larger text.

- **Goals:** complete the task with an equivalent outcome through any of these.
- **Constraints:** cannot change how the application was built; relies on defaults being right.

## Non-human

### Operating Agent

An AI agent connected to a running application that acts for a person.

- **Goals:** find each control by name, read its state, perform the actions a person could.
- **Constraints:** sees only what components expose; must not complete actions the application marks as needing a person.

### Coding Assistant

An AI agent that writes application code with the library for a developer.

- **Goals:** pick the right component, compose and theme it correctly, and, later, design a new component that follows the design system.
- **Constraints:** knows only what it can read; documentation for another release leads it to wrong code.

## Not actors

- **The browser and device** shape outcomes through user preferences and supported features. They appear as constraints and capabilities, by ruling, not as an actor.
- **The Foundation Library's maintainers** can change behavior underneath the library. That is handled by the release rule in `vision.md`, not by an actor.
- **A fidelity reviewer and an outside contributor** were considered and not adopted, to keep process weight low.
