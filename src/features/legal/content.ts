// The Terms of Use and Privacy Policy, kept as data so the sign-up summary and the full
// documents can't drift apart. Written by the student team for a Senior Design project;
// not reviewed by a lawyer or by Wichita State University.

/**
 * Stored on the profile at sign-up. Change it whenever the text below changes in a way
 * a student would care about, so the team can tell who agreed to which version.
 */
export const TERMS_VERSION = '2026-12-03-moderation';

export type LegalSection = { heading: string; body: string[] };
export type LegalDocument = { title: string; updated: string; sections: LegalSection[] };

// Shown on the sign-up screen before the checkbox (ETH-03): what we collect, in brief.
export const DATA_SUMMARY: string[] = [
  'Your WSU email and a password (stored hashed, never readable by us).',
  'Your username, display name, and optional profile photo, shown to other students.',
  'What you post: listings, board posts and comments, events, RSVPs, and club memberships.',
  'Your chat messages and photos, visible to chat members; admins can review individually reported messages and attachments.',
];

export const TERMS_OF_USE: LegalDocument = {
  title: 'Terms of Use',
  updated: 'December 3, 2026',
  sections: [
    {
      heading: 'About WUnified',
      body: [
        'WUnified is a campus marketplace and social app built by Team Campus Core, a group of Wichita State University students, as a Senior Design project. It is not an official Wichita State University service.',
      ],
    },
    {
      heading: 'Who can join',
      body: [
        'You need a WSU email address (@wichita.edu or @shockers.wichita.edu) that you can confirm. One account per person. Keep your password to yourself; you are responsible for what happens on your account.',
      ],
    },
    {
      heading: 'Buying and selling',
      body: [
        'WUnified only connects students. We are not part of any sale: we do not hold money, check items, or guarantee that a buyer or seller follows through. Meet in public places on campus and inspect items before you pay.',
        'Do not list anything illegal, stolen, dangerous, or against WSU policy, including weapons, drugs, alcohol, and academic work you are not allowed to share.',
      ],
    },
    {
      heading: 'How to behave',
      body: [
        'No harassment, threats, hate speech, spam, scams, or impersonating someone else. Only post photos and text you have the right to share.',
        'We may remove content or close accounts that break these rules.',
      ],
    },
    {
      heading: 'Your content',
      body: [
        'You own what you post. You let WUnified store it and show it to other signed-in students so the app can work. Deleting content or your account removes it from the app, but reported evidence and moderation records may be retained.',
      ],
    },
    {
      heading: 'No warranty',
      body: [
        'WUnified is a student project provided as is. It may have bugs, go offline, or lose data. Do not rely on it for anything important.',
      ],
    },
    {
      heading: 'Changes',
      body: [
        'If these terms change in a way that matters, we will update the date above and may ask you to agree again.',
      ],
    },
  ],
};

export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  updated: 'December 3, 2026',
  sections: [
    {
      heading: 'What we collect',
      body: DATA_SUMMARY,
    },
    {
      heading: 'Who can see it',
      body: [
        'Other signed-in students can see your username, display name, profile photo, WSU-verified badge, and what you post publicly: listings, board posts, comments, events, and club memberships.',
        'Chat messages and chat photos are visible to members of that chat. Administrators can also review individually reported messages and their reported attachments, but do not have general access to conversations. Your email address is never shown to other students.',
      ],
    },
    {
      heading: 'How we use it',
      body: [
        'To run and moderate the app: signing you in, confirming you are a WSU student, showing your content to other students, and reviewing reports. We do not sell your data or show ads.',
      ],
    },
    {
      heading: 'Where it is stored',
      body: [
        'Your data is stored with Supabase, our database and file hosting provider, in the United States. Database rules limit each account to the data it is allowed to see.',
      ],
    },
    {
      heading: 'Your choices',
      body: [
        'You can edit your profile at any time. From your Profile you can download a copy of your data or permanently delete your account, which removes your profile and content from the app. Report snapshots, reported chat attachments, and moderation records may remain after deletion, with no automatic retention period currently set. File deletion is best-effort, so other files may also remain if cleanup fails.',
      ],
    },
    {
      heading: 'Contact',
      body: [
        'Questions or requests: contact Team Campus Core through the WUnified project page on GitHub.',
      ],
    },
  ],
};
