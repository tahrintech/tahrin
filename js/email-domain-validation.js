async function queryDns(domain, type) {
    var url = new URL('https://dns.google/resolve');
    url.searchParams.set('name', domain);
    url.searchParams.set('type', type);

    var response = await fetch(url.toString(), {
        headers: { Accept: 'application/dns-json' }
    });
    if (!response.ok) {
        throw new Error('DNS lookup returned HTTP ' + response.status);
    }

    var result = await response.json();
    if (result.Status === 3) {
        return [];
    }
    if (result.Status !== 0) {
        throw new Error('DNS lookup failed with status ' + result.Status);
    }

    return Array.isArray(result.Answer) ? result.Answer : [];
}

export async function emailDomainCanReceiveMail(email) {
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return false;
    }

    var domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
    var mailExchanges = (await queryDns(domain, 'MX')).filter(function (answer) {
        return answer.type === 15;
    });

    if (mailExchanges.length > 0) {
        return mailExchanges.some(function (answer) {
            return !/^0\s+\.\s*$/.test(answer.data);
        });
    }

    var addressRecords = await Promise.all([
        queryDns(domain, 'A'),
        queryDns(domain, 'AAAA')
    ]);

    return addressRecords.some(function (answers) {
        return answers.some(function (answer) {
            return answer.type === 1 || answer.type === 28;
        });
    });
}
