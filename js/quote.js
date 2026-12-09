import { emailDomainCanReceiveMail } from './email-domain-validation.js';
import { getNeonClient } from './neon-client.js';

document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('quoteform');
    if (!form) return;

    var submitButton = form.querySelector('button[type="submit"]');
    var status = document.getElementById('quoteFormStatus');
    var modalElement = document.getElementById('thankYouModal');
    var thankModal = new bootstrap.Modal(modalElement);
    function showStatus(message, isError) {
        status.textContent = message;
        status.className = 'alert mb-0 ' + (isError ? 'alert-danger' : 'alert-success');
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        var formData = new FormData(form);
        var payload = {
            name: String(formData.get('name') || '').trim(),
            email: String(formData.get('email') || '').trim(),
            company: String(formData.get('company') || '').trim(),
            service: String(formData.get('service') || '').trim(),
            details: String(formData.get('details') || '').trim()
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Checking email...';
        status.className = 'alert d-none mb-0';
        var checkingEmail = true;

        try {
            var domainCanReceiveMail = await emailDomainCanReceiveMail(payload.email);
            checkingEmail = false;
            if (!domainCanReceiveMail) {
                showStatus('This email domain does not appear to accept email. Please check the address.', true);
                return;
            }

            submitButton.textContent = 'Sending...';
            var result = await getNeonClient().from('quote_requests').insert(payload);
            if (result.error) throw result.error;

            form.reset();
            thankModal.show();
        } catch (error) {
            console.error('Quote request could not be saved.', error);
            showStatus(checkingEmail
                ? 'We could not verify this email domain right now. Please try again.'
                : 'We could not submit your request. Check the Neon Data API setup and try again.', true);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Request A Quote';
        }
    });
});
