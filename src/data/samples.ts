import type { SampleRequest } from '../types/brief';

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'portfolio',
    label: 'Portfolio Website',
    category: 'Web Design',
    projectTitle: 'Personal Portfolio Website',
    note: 'Includes explicit pages, mobile requirement, deadline, and client asset responsibility.',
    text: 'I need a portfolio website with a homepage, about section, projects gallery, and contact form. The website should be modern and mobile-friendly. I need it completed by January 15. I will provide the content and images.'
  },
  {
    id: 'ecommerce',
    label: 'E-commerce Website',
    category: 'Commerce',
    projectTitle: 'Online Storefront',
    note: 'Very short request with major missing catalog, payment, and scope decisions.',
    text: 'Build a modern e-commerce website quickly. It should look professional, be user-friendly, and have all necessary features for selling products online.'
  },
  {
    id: 'college-cms',
    label: 'College Management System',
    category: 'EdTech',
    projectTitle: 'College Management Portal',
    note: 'Complex domain with unspecified user roles, authentication, and unlimited revision phrasing.',
    text: 'We want a complete college management system for students and faculty. It needs attendance tracking, course schedules, and a notice board. Make it fast, secure, and responsive. We need unlimited revisions until the administration signs off, and everything should be included within a reasonable budget.'
  },
  {
    id: 'fitness-app',
    label: 'Fitness Application',
    category: 'Health & Fitness',
    projectTitle: 'Workout & Nutrition Tracker',
    note: 'Contains contradictory platform/timeline statements to demonstrate conflict detection.',
    text: 'Create a fitness tracking application with daily workout logging, calorie counter, and progress charts. The app must be iOS-only for launch, though our team also expects it on Android and web on day one. Launch is planned for March 30, or ASAP if possible. Design should be clean and simple.'
  },
  {
    id: 'food-delivery',
    label: 'Food Delivery Application',
    category: 'Marketplace',
    projectTitle: 'Local Food Ordering Platform',
    note: 'Multi-sided platform with missing payment, driver tracking, and merchant onboarding specs.',
    text: 'We need a food delivery app where local customers can browse restaurant menus, place orders, and track delivery status. Please use React Native for the mobile apps and Node.js on the backend. Budget is $12,000 and we want an MVP in 8 weeks, plus any additional features we think of during testing.'
  },
  {
    id: 'business-landing',
    label: 'Business Landing Page',
    category: 'Marketing',
    projectTitle: 'B2B Consulting Landing Page',
    note: 'Classic vague corporate request with unquantified performance and design expectations.',
    text: 'Build a modern website for my business as soon as possible. It should look professional, load fast, rank well on Google, and have all the necessary features to convert visitors into leads.'
  },
  {
    id: 'mobile-app',
    label: 'Mobile Application',
    category: 'Mobile',
    projectTitle: 'Event Check-in Mobile App',
    note: 'Clear core workflow with missing offline sync, hardware, and store publishing ownership.',
    text: 'I need a mobile application for event check-in with QR code scanning, attendee list search, and instant badge printing support. Our designer will supply Figma screens next Monday. We are targeting an internal beta release by February 20.'
  }
];
