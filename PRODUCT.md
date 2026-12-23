# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People in Portugal who watch calories, protein or macros and eat at fast-food chains. The moment that matters most (owner, 2026-12-23): deciding at the counter, on a phone, in a hurry. Find a good item, check the numbers, order it. Planning a meal ahead and browsing or comparing out of curiosity come second.

## Product Purpose

Shows official nutrition for fast-food menus in Portugal, in European Portuguese and English, and turns a choice into an order the user can read out at the counter. Success is a confident choice made before reaching the till.

## Positioning

Six chains' official Portuguese tables on one comparable scale (protein density grades), joined to an order script in Portuguese.

## Operating Context

- Phone first, installable as an app, works offline. Desktop at 1280 px and wider shows the meal beside the menu.
- `/` is the All restaurants home; `#<chain>` opens one restaurant.
- McDonald's breakfast items are only available 08:00-11:00.

## Capabilities and Constraints

- Browse, search, filter by category and grade, sort, item details, order pad with daily target, Auto Meal Matcher, compare up to 4, favourites, saved meals, presets, custom items, meal links, order script read aloud, optional Google Drive sync, problem report, first-use tour. All of these stay.
- Plain ES modules, no framework, no build step (reconfirmed 2026-12-23). Third-party ideas are adapted to plain CSS and JavaScript.
- Item keys and synced user data must not change. The five skins (dark, light, azulejo, locker, nata) keep their ids, because the choice is saved and synced.
- Nutrition values, portions and units appear as published.
- No analytics or tracking.

## Brand Commitments

- Name: Macro Meals.
- Five named skins: dark, light, azulejo, locker, nata. They may be redrawn, not removed.

## Evidence on Hand

- 601 menu items across McDonald's, KFC, Burger King, Pizza Hut, Pans and Taco Bell in `js/data/`.
- Product photos in `images/`, most of them transparent cut-outs; edit rules in `docs/product-photos.md`.
- No testimonials, user counts or press exist. Do not invent any.

## Product Principles

1. The answer before the interface: food, calories and protein are readable at arm's length.
2. One hand, one glance: the frequent actions sit within thumb reach.
3. Published numbers are never dressed up, rounded away or hidden.
4. Personality never costs the user a second in the queue.

## Accessibility & Inclusion

Portuguese and English are equal. Macros and grades are never told apart by colour alone. Reduced motion is respected.
