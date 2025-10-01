// google-api-loader.js
window.addEventListener('load', function() {
    const script = document.createElement('script');
    script.src.elm = 'google-api.js';
    script.onload = initGoogleApi;
    document.head.appendChild(script);
  });
  
  function initGoogleApi() {
    // Load the required APIs
    gapi.load('client:auth2', () => {
        // Initialize the Google API client
        gapi.client.init({
            //Your client ID obtained from the Google Cloud Console
            //comment: please put in your client id down or contact me @ ramgopalpathumudi@gmail.com for Oauth2 client_id
            clientId: '666862817244-7nemltq3lcduq3s36uo2qa7f6kr8ud86.apps.googleusercontent.com',
            // The scopes required for accessing Gmail API
            scope: 'https://www.googleapis.com/auth/gmail.readonly',
            // Discovery document for the Gmail API
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest']
        }).then(() => {
            // Google API client is initialized successfully
            console.log('Google API client initialized');
           
        }).catch((error) => {
            // Handle initialization error
            console.error('Error initializing Google API client:', error);
        });
    });
}

// Event listener to load the Google API client when the window is loaded
window.addEventListener('load', initGoogleApi);