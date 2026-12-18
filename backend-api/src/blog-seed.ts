/**
 * Articles d'exemple ajoutés en brouillon au premier démarrage (voir seedBlog dans blog.ts).
 * Les faits cités reprennent ceux du site (guide du ferry, FAQ, circuits) : à relire par le client avant publication.
 */
import type { BlogPost } from './storage.ts'

type Seed = Pick<BlogPost, 'slug' | 'title' | 'metaTitle' | 'description' | 'cover' | 'body' | 'relatedTours'>

export const seedPosts: Seed[] = [
  {
    slug: 'is-tangier-worth-visiting-from-southern-spain',
    title: 'Is Tangier worth visiting from southern Spain?',
    metaTitle: 'Is Tangier Worth Visiting from Southern Spain?',
    description:
      'Is a day trip to Tangier from Tarifa, Marbella or Seville worth it? What you can see in a day, how the ferry works, and when to stay longer.',
    cover: { kind: 'site', key: 'bayFromBeach' },
    relatedTours: ['tangier-walking-tour', 'cap-spartel-hercules-caves', 'tangier-food-tour'],
    body: `If you are staying in Tarifa, Marbella, Málaga or Seville, Africa is closer than it looks on the map. On a clear day you can see the Moroccan coast from the beaches of Tarifa, and the fast ferry takes about an hour. The real question is not whether you *can* go, but whether a single day in Tangier is worth the effort.

Our short answer, after years of meeting travellers at the port: **yes, if you cross from the right port and plan the day around your sailings.**

## What makes Tangier different from a day in Spain

Tangier is not a Moroccan theme park for day trippers. It is a working port city with a medina that people still live in, a Kasbah above the sea, cafés where writers and painters spent decades, and markets where locals shop for the week.

In a few hours you hear Arabic, Spanish, French and English in the same street, you drink mint tea on a terrace above the strait, and you look back at Spain from the other side. For many of our guests, that change of continent in one hour is the whole point of the trip.

## What you can realistically see in one day

With a morning crossing and an early-evening return, you usually have **six to eight hours on land**. That is enough for one of these days:

- **The medina and the Kasbah on foot**: the Grand Socco, the old streets, the Kasbah walls, the views over the port, and a stop for tea. See our [Tangier walking tour](/tours/tangier-walking-tour/).
- **The coast and the city**: the Cap Spartel lighthouse where the Atlantic meets the Mediterranean, the Caves of Hercules, a camel ride on the beach, then the old town. See the [Cap Spartel and Caves of Hercules tour](/tours/cap-spartel-hercules-caves/).
- **Tangier through its food**: markets, street snacks, spices and a proper Moroccan lunch. See the [Tangier food tour](/tours/tangier-food-tour/).

What does *not* fit in a day from Spain is Chefchaouen, the blue town. It is a full day from Tangier on its own. If it is on your list, stay at least one night in Tangier.

## The ferry decides your day

The single most important choice is the port you cross from:

- **Tarifa to Tangier Ville**: about one hour, and you land in the city centre. The medina is a few minutes' walk from the exit. This is the route most of our day-trip guests take.
- **Algeciras to Tanger Med**: about an hour and a half, but Tanger Med is around 45 kilometres from the city, so you need a transfer of roughly 45 minutes each way.

For a day trip, Tarifa almost always wins. Our [Tangier ferry guide](/tangier-ferry-guide/) explains both routes, what to check on your ticket and what happens when you land.

## From Marbella, Málaga or Seville

No ferry leaves from the Costa del Sol. You drive or take a transfer to Tarifa first (about an hour and a quarter from Marbella), then cross. It is very doable with an early start, and we can arrange a private transfer from your hotel to the port and back so the day is door to door. Each departure city has its own page: [day trips to Tangier from Spain](/day-trips-from-spain/).

## When a day trip is *not* worth it

Be honest with yourself about these points before you book:

- **You only have a few hours between sailings.** Under four hours on land, the day feels rushed.
- **The forecast is very windy.** Ferries from Tarifa are sometimes late or cancelled in strong wind. Keep a flexible day if you can.
- **You want to see Chefchaouen or Fes.** Plan a stay in Morocco rather than a day trip.

## Why go with a local guide

You can visit Tangier on your own. But on a day trip, time is the scarce resource: a guide waiting at the port, a route that matches your sailings, and someone who walks you back to the terminal on time take the stress out of the day. We wrote a separate article about [hiring a guide in Tangier](/blog/hiring-a-guide-in-tangier/) if you are weighing it up.

## Practical checklist

- A **valid passport** (an ID card is not enough to enter Morocco).
- Make sure your ticket says **Tangier Ville** if you cross from Tarifa.
- Check the **local time** when you land: Morocco's clock can differ from Spain's by up to an hour depending on the season.
- Euros and cards are widely accepted in Tangier, but some cash is useful in the medina.

## Our verdict

Tangier is one of the most rewarding day trips you can take from southern Spain: a different continent, a real city and a living medina, one hour from Tarifa. Choose the Tarifa ferry, give yourself six hours or more on land, and decide in advance whether you want the medina, the coast or the food.

If you tell us your dates and the sailings you are looking at, we will suggest a day that fits them. [Plan your day trip with us](/contact/).`,
  },
  {
    slug: 'hiring-a-guide-in-tangier',
    title: 'Hiring a guide in Tangier: what to know before you book',
    metaTitle: 'Hiring a Guide in Tangier: What to Know',
    description:
      'Do you need a guide in Tangier? When a private guide is worth it, what a good tour includes, questions to ask before booking, and how to avoid surprises.',
    cover: { kind: 'site', key: 'medinaLane' },
    relatedTours: ['tangier-walking-tour', 'cap-spartel-hercules-caves'],
    body: `Tangier's medina is a maze of lanes that climb from the port to the Kasbah. Some visitors love getting lost in it; others spend half their day looking at a map. Whether you need a guide depends on your time, your pace and what you want to get out of the city.

Here is an honest guide to hiring one, written by people who guide in Tangier every day.

## Do you really need a guide in Tangier?

**You probably don't need one** if you are staying several days, enjoy wandering without a plan and don't mind taking a wrong turn or two.

**A guide makes a real difference** if:

- you are on a **day trip from Spain** and have a ferry to catch at a fixed time;
- you want to understand what you are looking at: the history of the international zone, the Kasbah, the writers and musicians who lived here;
- you are travelling with **children or older relatives** and want a route without steep detours;
- you want to go **beyond the medina**, to Cap Spartel, the Caves of Hercules, Asilah or Chefchaouen, with private transport;
- you would rather not deal with unsolicited "guides" and shop detours on your own.

## Private guide or group tour?

Group tours are cheaper per person, but the route, the pace and the stops are fixed. A private tour is built around you: you choose the start time, you linger where you like, you skip what doesn't interest you, and lunch happens when you are hungry.

All our tours are private: only you and your travelling companions take part. For a day trip, that flexibility matters most when the ferry is late or the sea is rough and the day has to be rearranged.

## What a good guided day in Tangier includes

Whoever you book with, a well-organised day usually means:

- a **meeting point that suits you**: your hotel, the port exit or the ferry terminal;
- a **clear duration and route** agreed in advance (our walking tour takes about three hours, the coast and city day five to six);
- **private transport** for anything outside the medina;
- **time for lunch** somewhere locals actually eat;
- for day trippers, a guide who **walks you back to the terminal** with a margin before your sailing.

## Questions to ask before you book

Ask these by email or WhatsApp before you pay anything. A serious company answers them clearly.

1. **What exactly is included?** Guide, transport, entrance fees, lunch, ferry tickets? (With us, the ferry ticket is bought separately from the ferry company; we help you choose sailings and buy it if you wish.)
2. **Is the tour private?**
3. **Which languages does the guide speak?** Our guides speak Arabic, French, English and Spanish.
4. **Where and when do we meet, and how do I reach you on the day?**
5. **How and when do I pay?** We take dirhams or euros in cash at the end of the tour; a deposit is required for some tours and dates.
6. **Are there shop stops?** You should be able to say no to any shop visit.
7. **What happens if the ferry is late or cancelled?**

## Avoiding unofficial guides

Around the port and the entrances to the medina, you may be approached by people offering to show you the way. Most are harmless, but the "tour" often ends in a shop and a request for money. A polite *"no, thank you, we already have a guide"* is enough. Booking in advance, with a named contact and a clear meeting point, avoids the situation altogether.

## How much time should you book?

- **2 to 3 hours**: the medina and the Kasbah on foot, or a food tour.
- **5 to 6 hours**: the city plus the coast (Cap Spartel, the Caves of Hercules, a camel ride), or Asilah.
- **A full day**: Chefchaouen, the blue town in the Rif mountains.

If you are crossing from Spain, read our article on [whether Tangier is worth visiting from southern Spain](/blog/is-tangier-worth-visiting-from-southern-spain/) and the [Tangier ferry guide](/tangier-ferry-guide/) first: the sailings set the length of your day.

## Book a private guide in Tangier

Tell us your dates, how many you are, what interests you and, if you come from Spain, your ferry times. We usually reply within 24 hours with a proposal built around you. [Contact us](/contact/) or browse [all our tours](/tours/).`,
  },
]
