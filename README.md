# ms-content
* Confluence Documentation: [ms-content](https://nbcu-ot.atlassian.net/wiki/x/CItaCQt)
* UPR Enterprise and Solution Architecture: [UPR-Services](https://gitlab.use.ucdp.net/udx-architecture/upr-services)
## ServiceNow CI
UDX Digital: ms-content ([7039707](https://nbcu.service-now.com/nav_to.do?uri=cmdb_ci_appl.do?sys_id=c54dde4edb7200d491b7a47813961982))
## Features Supported
* The content service is responsible for loading content from the CMS platform in the language specified by the guest.

## Associated Processors
* None

## Deployment Targets
* AzureEastUS

## PCI Zone
* No

## Dependencies
### Internal Services
* N/A

### External Services
* Tridion

### Technologies Used
* Elastic APM and Kibana (Standard)

## Development
| :warning: WARNING: Make sure not to push .env to repo, it is here to bootstrap the service in a working situation and as an example to help you run the service locally, .env file is already ignored in .gitignore |
| --- |

### Install Dependencies
```
npm ci
```

### Test
```
npm test
```

### Start
```
npm run start
```

### Lint
Lint the application before making commits:
```
npm run lint
```

## Contacts/Maintainers
UDXIntegrationServices@uniparks.com \
https://nbcu-ot.atlassian.net/wiki/spaces/UPA/pages/156926217/Repository+Assignments

## Meta
Copyright NBCUniversal, 2017. All Rights Reserved.
