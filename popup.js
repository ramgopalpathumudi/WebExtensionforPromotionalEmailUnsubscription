//PREREQUISITE: Put your unique client id in google-api-loader.js & manifest.json or contact ramgopalpathumudi@gmail.com for Oauth 2.0 client_id. Please read readme file for more info.

document.addEventListener('DOMContentLoaded', function() {
    // event listeners 
    document.getElementById('fetch-messages-btn').addEventListener('click', fetchMessages);
    document.getElementById('delete-selected-btn').addEventListener('click', deleteSelectedMessages);
    document.getElementById('unsubscribe-button').addEventListener('click', setFilterEmail);
    document.getElementById('move-to-trash-promotions').addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'moveToTrash', query: 'category:promotions' });
        alert('Promotional emails moved to trash successfully');
    });

    //function to handle mail fetching
    function fetchMessages() {
        chrome.identity.getAuthToken({ interactive: true }, function(token) {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError.message);
                return;
            }
    
            const headers = new Headers();
            headers.append('Authorization', 'Bearer ' + token);
    
            fetch('https://www.googleapis.com/gmail/v1/users/me/messages', { headers })
                .then(response => response.json())
                .then(data => {
                    const emailList = document.getElementById('email-list');
                    emailList.innerHTML = ''; // clear old emails
    
                    const messages = data.messages || [];
                    if (messages.length === 0) {
                        emailList.innerHTML = '<li>No promotional emails found.</li>';
                        return;
                    }
    
                    const messagePromises = messages.map(message => fetchMessageDetails(message.id, headers));
    
                    Promise.all(messagePromises)
                        .then(messageDatas => {
                            const promoMessages = messageDatas.filter(messageData => checkForPromotionalEmail(messageData));
    
                            if (promoMessages.length === 0) {
                                emailList.innerHTML = '<li>No promotional emails found.</li>';
                                return;
                            }
    
                            promoMessages.forEach(messageData => {
                                const sender = messageData.payload.headers.find(header => header.name === 'From').value;
                                const listItem = document.createElement('li');
                                listItem.classList.add('email-item', 'promo-email');
                                listItem.dataset.sender = sender; // Save sender's email address
    
                                const checkbox = document.createElement('input');
                                checkbox.type = 'checkbox';
                                checkbox.classList.add('message-checkbox');
                                checkbox.dataset.messageId = messageData.id;
                                listItem.appendChild(checkbox);
    
                                const emailInfo = document.createElement('span');
                                emailInfo.innerHTML = formatEmail(messageData);
                                listItem.appendChild(emailInfo);
    
                                emailList.appendChild(listItem);
                            });
    
                            const deleteSelectedBtn = document.getElementById('delete-selected-btn');
                            deleteSelectedBtn.style.display = 'block';
                            console.log('Promotional messages fetched and displayed');
                            alert('Promotional Emails fetched');
                        })
                        .catch(error => console.error('Error fetching message details:', error));
                })
                .catch(error => console.error('Error fetching messages:', error));
        });
    }
    
    //function to fetch mails with relevant messageId by gmail API calls
    async function fetchMessageDetails(messageId, headers) {
        const response = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}`, { headers });
        return await response.json();
    }

    //function to detect Promotional Emails
    function checkForPromotionalEmail(messageData) {
        const payload = messageData.payload;
    
        // Check body for unsubscribe links
        const body = payload.parts ? payload.parts.find(part => part.mimeType === 'text/html' && part.body.size > 0) : null;
        if (body) {
            try {
                const decodedBody = atob(body.body.data.replace(/-/g, '+').replace(/_/g, '/'));
                const bodyHTML = new DOMParser().parseFromString(decodedBody, 'text/html');

                // Check for keywords in spans (body&banner)
                const unsubscribeSpans = bodyHTML.querySelectorAll('span');
                for (const span of unsubscribeSpans) {
                    const textContent = span.textContent.toLowerCase();
                        if (
                                textContent.includes('unsubscribe') ||
                                textContent.includes('opt-out') ||
                                textContent.includes('remove me')||
                                textContent.includes('manage preferences')||
                                textContent.includes('stop receiving')||
                                textContent.includes("don't send me emails")||
                                textContent.includes("Un-Subscribe")
                                //can add more relavant ones
  
                           ) {
                                 console.log('Unsubscribe text found in span');
                                 return true;
                             }
                }

                // check for keywords in anchor (body&banner)
                const unsubscribeAnchors = bodyHTML.querySelectorAll('a');
                for (const a of unsubscribeAnchors) {
                    const textContent = a.textContent.toLowerCase();
                    if (
                        textContent.includes('unsubscribe') ||
                        textContent.includes('opt-out') ||
                        textContent.includes('remove me') ||
                        textContent.includes('manage preferences') ||
                        textContent.includes('stop receiving') ||
                        textContent.includes("don't send me emails") ||
                        textContent.includes("Un-Subscribe")
                        //can add more
        
                        ) {
                            console.log('Unsubscribe text found in anchor');
                            return true;
                        }
                    }


            } catch (error) {
                console.error('Error parsing body HTML:', error);
                return false;
            }
        }
    
        return false;
    }

    //function to format mail to display on UI
    function formatEmail(messageData) {
        
     
        
        const headers = messageData.payload.headers;
        const fromHeader = headers.find(header => header.name.toLowerCase() === 'from');
        const subjectHeader = headers.find(header => header.name.toLowerCase() === 'subject');
        const from = fromHeader ? fromHeader.value : 'Unknown Sender';
        const emailHeader= headers.find(header => header.name.toLowerCase() == 'email');
        const email= emailHeader ? emailHeader.value : '';

        const subject = subjectHeader ? subjectHeader.value : 'No Subject';
        return `<strong>From:</strong> ${from} ${email} | <strong>Subject:</strong> ${subject}`;
    }

    //function to handle mail deletion
    function deleteSelectedMessages() {
        const selectedCheckboxes = document.querySelectorAll('.message-checkbox:checked');
        const messageIds = Array.from(selectedCheckboxes).map(checkbox => checkbox.dataset.messageId);
        if (messageIds.length === 0) {
            alert('Please select at least one message to delete.');
            return;
        }

        chrome.identity.getAuthToken({ interactive: true }, function(token) {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError.message);
                return;
            }

            const headers = new Headers();
            headers.append('Authorization', 'Bearer ' + token);

            const deletePromises = messageIds.map(messageId => deleteMessage(messageId, headers));

            Promise.all(deletePromises)
                .then(() => {
                    console.log('Selected messages deleted successfully');
                    alert('Successfully deleted')
                    fetchMessages(); // Refresh the message list
                })
                .catch(error => console.error('Error deleting messages:', error));
        });
    }

    //function to delete mails
    function deleteMessage(messageId, headers) {
        return fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}`, {
            method: 'DELETE',
            headers: headers
        });
    }

    //function to handle unsubscription/filtering
    function setFilterEmail() {
        chrome.identity.getAuthToken({ interactive: true }, function(token) {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError.message);
                return;
            }
        })
        const selectedCheckboxes = document.querySelectorAll('.message-checkbox:checked');
        if (selectedCheckboxes.length === 0) {
            alert('Please select at least one message to set the filter.');

            return;
        }
        
        const senderEmails = Array.from(selectedCheckboxes).map(checkbox => {
            const sender = checkbox.closest('.email-item').dataset.sender;
            //splitting the sender string by '<' and '>' to get the email address part
            const email = sender.split('<')[1].split('>')[0];
            return email;
        
        
        });
    
        //store the sender emails in local storage
        chrome.storage.local.set({ 'filterEmails': senderEmails }, function() {
            console.log('Filter emails set:', senderEmails);
            //create filters for the selected email addresses
            createFilters(senderEmails);
        });
    }

    //function to Unsubscribe from mail or blocking
    function createFilters(emails) {
        const promises = emails.map(email => {
            const filter = {
                "criteria": {
                    "from": email
                },
                "action": {
                    "addLabelIds": ["TRASH"] 
                }
            };
    
            return new Promise((resolve, reject) => {
                chrome.identity.getAuthToken({ interactive: true }, function(token) {
                    if (chrome.runtime.lastError) {
                        console.error(chrome.runtime.lastError.message);
                        reject(chrome.runtime.lastError.message);
                        return;
                    }
    
                    const headers = new Headers();
                    headers.append('Authorization', 'Bearer ' + token);
                    headers.append('Content-Type', 'application/json');
    
                    fetch('https://www.googleapis.com/gmail/v1/users/me/settings/filters', {
                        method: 'POST',
                        headers: headers,
                        body: JSON.stringify(filter)
                    })
                    .then(response => {
                        if (response.ok) {
                            console.log(`Filter created successfully for ${email}.`);
                            alert('Email/s unsubscribed successfully');
                            resolve();
                        } else {
                            console.error(`Failed to create filter for ${email}:`, response.statusText);
                            reject(response.statusText);
                        }
                    })
                    .catch(error => {
                        console.error(`Error creating filter for ${email}:`, error);
                        reject(error);
                    });
                });
            });
        });
    
        Promise.all(promises)
            .then(() => {
                console.log('All filters created successfully.');
                // Refresh the message list after creating filters
                fetchMessages();
            })
            .catch(error => console.error('Error creating filters:', error));
    }
});
