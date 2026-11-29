# Interview record: Architecture

- **Date:** 2026-11-28
- **Target:** Architecture (Stage 2), Greenfield. Upstream: `prd/` v0.0.2.
- **Channel and format:** as in `2026-11-28-interview-prd.md`. Calibration reused: full sweep, up to 3 spikes each agreed first, write the stage, then pause.
- **Standing preferences added by the owner:** the constitution must not be verbose; a stage review comes from an isolated reviewer and is returned directly, with no review file.

## Rulings

The owner took the recommended option on every question. "Rejected" lists the other options shown.

| # | Question | Ruling | Rejected |
| :--- | :--- | :--- | :--- |
| C1 | Component used with no Theme | A built-in baseline Theme applies | Fail with a message; render without Material appearance |
| C2 | Incorrect use of a component | Warn in development, degrade safely in a live application; a missing accessible name is the most serious kind | Always stop with an error; warnings a team can make strict |
| C3 | Knowing which Material Symbols an application uses | Found automatically when the application is built, with a manual list for names known only at run time | Team declares every symbol; fetched on demand while running |
| C4 | Who owns the Agent Bridge | The application. Components only declare what an agent may see and do | A ready setup from the library; the library owns it |
| C5 | Where Theme, Device Preferences, overrides, Density Level, and direction combine | Once per region; components follow the result | Each component works it out; the application combines them |
| C6 | First paint for a returning person | Their saved choice, before anything is shown, including on the server. Where and when to save stays with the application | Device preference first; left to the application |
| C7 | Where generated design values live | Saved in the project, regenerated on purpose, with a check that they still match the reference | Regenerated at every build; saved with hand edits |
| C8 | Ready-made web components on a server | Run a spike first. Closed by `SPK-MEW-OD002`: the library writes the markup on the server (OD-02) | Exempt web components from server rendering; no ready-made web components |
| C9 | Motion principle | Styles first; script only where styles can't do the job, each use a listed exception | One scripted motion engine; styles only |
| C10 | Release Gate checks | Written once, independent of framework, run against every Launch Framework, and the same checks go to teams | Separate checks per framework; shared gates with separate team checks |
| C11 | Two Launch Frameworks on one page | Supported, sharing one Theme and settings. Agent coverage of a mixed page is a risk to test, not a promise | Each sets up its own; one framework per page |
| C12 | Installed Foundation Library version differs from the verified one | Warn in development and keep running | Refuse to run; say nothing |
| C13 | Source of a component's options, parts, agent actions, documentation, and status | One description per component; reference documentation, the Status Table, and cross-framework checks derive from it. Guides stay hand-written | Written separately and checked; derived from one framework's version |
| C14 | One Component Family using another | Only through its public form. The owner asked whether this limits developers building their own components; it doesn't, which led to C16 | Free reuse of internals; no reuse |
| C15 | Theme generation and contrast checking | Usable alone, with no knowledge of components or frameworks | Part of the components; ahead-of-time tool only |
| C16 | Material building blocks (press feedback, shape change, spring motion, elevation, focus indication) | Public, and the library's own components use them the same way | Public later; internal with guidance only |
| C17 | Before script loads, or if it never does | Components look right and what the browser does unaided keeps working | Look right but wait for script; hidden until ready |
| C18 | A Material Symbol can't be loaded | Its space stays reserved and the control keeps its accessible name; reported in development | Show the symbol's name as text; collapse the space |
| C19 | How far the shared description defines each framework's version | It fixes names, options, option-to-appearance mapping, rules, and agent actions; each framework's version is a small hand-written adapter; shared checks catch differences | Structure shared and adapters generated; web components underneath everything |
| C20 | Servers that can't run the library's code | Markup prepared ahead of time; otherwise components fill in when the page becomes interactive | Only servers that run the library's code; leave open |
| C21 | A Foundation Library defect with no workaround blocks a Release Gate (asked after review; rulings A32 and A35 pulled apart) | The component is available with its family at preview and the limitation documented | Released with the limitation listed; depends on which gate |
| C22 | A released family fails a gate after a Material Reference or Foundation Library update (asked after review) | The update waits until every released family passes again | The family returns to preview; stays released with a known issue |

## Spike

`SPK-MEW-OD002`, 2 of 3 points spent, run in a simulated page with no real browser. It used the first of up to three spikes. Its findings that bind this stage:

- Server markup written by the library matched the upgraded web components on 15 of 15 elements.
- 22 of 24 style rules were shared by two frameworks.
- The Agent Bridge listed the same entries in both frameworks, and covered a mixed page only when both shared one copy of the Foundation Library.
- The server step reads part attributes through the Foundation Library's testing entry, which isn't meant for production use.
- Wrong server markup isn't repaired on activation.
- The Foundation Library's part names are generic, so styling by them alone would restyle parts the library doesn't own (inferred, not tested).
- Real painting, animation, press behavior, element upgrade timing, and form submission are unproven.

## Sources

- The Foundation Library's package documentation at `0.1.0-beta.17`, read by a research agent: it ships preference storage and a script that applies saved values before first paint; its web components use light DOM and expect hand-written server markup; its small behavior styles arrive only after a component starts in the browser.
- `SPK-MEW-OD002` for every measurement.

## Framework defaults stated back, not asked

- **Dependency direction:** adapters depend on descriptions; nothing framework-neutral depends on an adapter.
- **Appearance scoping:** the library marks its own Parts and styles only by that marker (from the spike, for CAP-047).
- **Upstream gap:** the testing-entry dependence follows ruling A32: work around, report upstream, record publicly.
- **Threat notes:** scaled to one trust decision, the application's approval of agent actions.

## Routed to Stage 1

Rulings C1, C2, C6, C11, C12, C16, C17, C18, and C20 add product-visible behavior and entered `prd/` as v0.1.0. Rulings C4, C15, C21, and C22 followed as v0.2.0, after the stage review.

## Authorization and stop boundary

- **Authorized:** write the Stage 1 update and the Stage 2 files, validate, commit on `chore/init-constitution`, and have an isolated reviewer check the result.
- **Stop:** after that, for the owner. The TechSpec interview doesn't start until the owner says so.

## Carried to Stage 3

- Prove appearance, motion, and press behavior in real browsers; the spike couldn't.
- Decide how the server markup step gets a part's attributes without the Foundation Library's testing entry, or accept and record the dependence.
- The equivalence check between server markup and activated markup must run on every Foundation Library upgrade.
- The spike didn't cover the third Launch Framework.
