/**
 * Sign-in with Google. The id is public by design: Google accepts it only from the addresses listed in the console.
 * How to get one is written in readme.md, section "Вход через Google". While it is empty the button is not shown.
 */
export const GOOGLE_ID = '185770281620-fij8p2cnnubcot569sd4sb5hj6oh0521.apps.googleusercontent.com';
/** Progress on the player's own Google Drive needs more settings in the console (see readme.md). Until then its button is hidden. */
export const GOOGLE_DRIVE = false;
/** Presenters: salted SHA-256 of the mail address, so that the address itself is not in the public repository. */
export const ADMINS = ['14f18a7b17d2899152f64a901ea58968395ad2962c3eed9a0fb342b7b8fd35ed'];
/** The same for the code that opens the presenter's account without Google and without the internet. */
export const SHOW_CODES = ['385cda44149a1362bc4847bc666422b97731f90a5d0e4302921b8bb59d7500fa',
  '60f04d58614ca600166c1cf2b86d8f7c1040fde71913193ce29545936a73455f'];
