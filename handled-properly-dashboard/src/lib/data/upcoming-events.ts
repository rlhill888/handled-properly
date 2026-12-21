// Upcoming Events on the landing page. Placeholder data for now: made-up
// events with stock photos from Unsplash, and buttons that don't go
// anywhere yet. Swap this for real events (say, managed in the admin portal
// like Featured Events) when they exist.

export type UpcomingEvent = {
  id: string;
  title: string;
  /** The day it happens, as YYYY-MM-DD. */
  date: string;
  location: string;
  imageUrl: string;
  /** "tickets" shows a Buy Tickets button, "info" a Learn More one. */
  action: "tickets" | "info";
};

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=900&q=75`;

export const PLACEHOLDER_UPCOMING_EVENTS: UpcomingEvent[] = [
  {
    id: "runway-after-dark",
    title: "Runway After Dark",
    date: "2027-02-13",
    location: "Brooklyn, NY",
    imageUrl: photo("1516450360452-9312f5e86fc7"),
    action: "tickets",
  },
  {
    id: "chefs-table",
    title: "The Chef's Table: A Private Supper",
    date: "2027-03-06",
    location: "Tribeca, New York",
    imageUrl: photo("1511795409834-ef04bbd61622"),
    action: "info",
  },
  {
    id: "rooftop-spring-social",
    title: "Rooftop Spring Social",
    date: "2027-04-17",
    location: "Williamsburg, NY",
    imageUrl: photo("1519671482749-fd09be7ccebf"),
    action: "tickets",
  },
  {
    id: "swim-week-opening-night",
    title: "Swim Week Opening Night",
    date: "2027-05-28",
    location: "Miami Beach, FL",
    imageUrl: photo("1492684223066-81342ee5ff30"),
    action: "info",
  },
];
