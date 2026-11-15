---
title: "Post release"
date: 2026-11-15
---

As with every major release so far, the first few weeks brought a few suggestions and surfaced a few bugs. Due to some last minute work I’ve made the tutorial more annoying than it should have been. Each task update would close the side panel (selected star, colony, fleet). This was not intentional and not directly reported. It started as a complaint about an unclear step, and honestly phrasing what to right click/long tap without taking up the entire screen was a challenge before too.

But the remark got me to take a closer look at the tutorial and see the panel issue, too early step completion bug, random crash, and platform incompatible instruction. Faulty step completion was a faulty copy paste from pre-rewrite version. Selecting a colony would emit the wrong event to tutorial mode script. The instructions case was a proper copy paste job but with missing adaptation to the new multiplatform situation. The instructions for how to use fingers on the screen are applicable to Android version but not for desktop and web (assuming it’s desktop also since I can’t really tell if it is on mobile or not). This was not something that came out of the box with the LibGDX framework but I’ve found a convenient way for wrapping its localization and overriding only some texts for only some platforms. Without the need to duplicate common texts.

Crash turned out to be a race condition between a thread where rendering happens and where tutorial script runs. Why does the script run on background thread? Because it was treated as a privileged player. So I had to rework the so-called turn broker, a system that dictates who plays a turn when (and on which thread). Now modes can have their own turn start logic that is guaranteed to run before players and no “special player” hack is needed.

And I smuggled in a round of code clean up that I did not want to torpedo the release. It had potential to do so because I was not sure what the outcome of messing with the build tools would be. The outcome had a few obstacles but with enough time they were cleared and now the build time is super short, and everything is up to date.

Oh, and one more thing, as per player request there is a setting for controlling screen rotation on the phone. Previously I assumed that whoever wanted it could just use the phone’s own setting but on the closer look, yeah, that’s super clumsy.

What is next? Unless there is something urgent, I’ll take a few more weeks off the project to catch up with other things I work on. But when I come back I’m inclined to finish espionage now that UI and graphics are easy to make.

