import {
    ConnectorMockUtility,
    ConnectorResponseModel,
    UnknownHttpError
} from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import {
    TridionComponentLinkGraphQlResponseModel,
    TridionComponentLinkMockUtility,
    TridionComponentLinkQueryResponseModel,
    TridionComponentPresentationConnectionResponseModel,
    TridionComponentPresentationsMockUtility,
    TridionConnector,
    TridionContentLabelMockUtility,
    TridionContentLabelResponseModel,
    TridionContentMockUtility,
    TridionContentResponseModel,
    TridionFieldsMockUtility,
    TridionGraphQlMockUtility,
    TridionPageMockUtility,
    TridionPageNodeResponseModel,
    TridionPagesMockUtility,
    TridionPageResponseModel,
    TridionPublicationMappingGraphQlResponseModel,
    TridionPublicationMappingMockUtility,
    TridionPublicationMappingResponseModel,
    TridionDynamicCategoriesGraphQlResponseModel,
    TridionCategoriesGraphQlResponseModel,
    TridionCategoriesMockUtility,
    TridionCategoryMockUtility,
    TridionDynamicCategoriesMockUtility,
    TridionDynamicCategoriesQueryResponseModel,
    TridionComponentPresentationGraphQlResponseModel,
    TridionComponentPresentationsGraphQlResponseModel,
    TridionCategoriesConnectionGraphQlResponseModel
} from "@udx-node/tridion-connector";
import { expect } from "chai";
import Chance from "chance";
import sinon, { SinonStub } from "sinon";
import { PublicationTypeEnum } from "../../../enums/publication-type.enum";
import { logger } from "../../../logger";
import { TridionComponentPresentationLogicModel } from "../../../models/logic/tridion-component-presentation.logic.model";
import { TridionPageLogicModel } from "../../../models/logic/tridion-page.logic.model";
import { ContentTridionAdapter } from "../content.tridion.adapter";

const chance = new Chance();

ErrorHandlingUtility.configureUtility(logger, {});

describe("[Adapter] ContentTridionAdapter", function() {
    describe("[Method] getContentByIds", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getContentByIds");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] ExtendCl Is Undefined", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let publicationType: PublicationTypeEnum;
            let language: string;
            let ids: string[];
            let extendCl: boolean | undefined;
            let connectorResult: ConnectorResponseModel<TridionContentResponseModel[]>;

            let result: TridionContentResponseModel[];
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                publicationType = PublicationTypeEnum.web;
                language = "en/US";
                ids = [TridionFieldsMockUtility.contentId()];

                connectorResult = ConnectorMockUtility.connectorResponseModel({ data: [TridionContentMockUtility.tridionContentResponseModel()] });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getContentByIds(
                        resortAreaCode,
                        publicationType,
                        language,
                        ids,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
                expect(result).to.have.lengthOf(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let publicationType: PublicationTypeEnum;
            let language: string;
            let ids: string[];
            let extendCl: boolean | undefined;

            let result: TridionContentResponseModel[];
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                publicationType = PublicationTypeEnum.web;
                language = "en/US";
                ids = [TridionFieldsMockUtility.contentId()];

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getContentByIds(
                        resortAreaCode,
                        publicationType,
                        language,
                        ids,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getTMContentByIds", function() {
        context("[Success] Returns Team Member Content", function() {
            let connectorStub: SinonStub;
            let publicationType: PublicationTypeEnum;
            let language: string;
            let ids: string[];
            let extendCl: boolean;
            let connectorResponse: ConnectorResponseModel<TridionContentResponseModel[]>;
            let result: TridionContentResponseModel[];

            before(async function() {
                const resortAreaCode = chance.pickone(Object.values(ContentResortAreaCodeEnum));
                publicationType = chance.pickone(Object.values(PublicationTypeEnum));
                language = chance.string();
                ids = [TridionFieldsMockUtility.contentId()];
                extendCl = chance.bool();
                connectorResponse = ConnectorMockUtility.connectorResponseModel({
                    data: [TridionContentMockUtility.tridionContentResponseModel()]
                });
                connectorStub = sinon.stub(TridionConnector.prototype, "getContentByIds").resolves(connectorResponse);

                result = await ContentTridionAdapter.getTMContentByIds(resortAreaCode, publicationType, language, ids, extendCl);
            });

            after(function() {
                connectorStub.restore();
            });

            it("should pass the correct parameters and return the mocked response data", function() {
                expect(connectorStub.calledOnceWithExactly(language, ids, extendCl, publicationType)).to.equal(true);
                expect(result).to.equal(connectorResponse.data);
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let connectorStub: SinonStub;
            let sourceError: UnknownHttpError;
            let errorResponse: unknown;

            before(async function() {
                const resortAreaCode = chance.pickone(Object.values(ContentResortAreaCodeEnum));
                const publicationType = chance.pickone(Object.values(PublicationTypeEnum));
                sourceError = new UnknownHttpError({ message: chance.sentence() });
                connectorStub = sinon.stub(TridionConnector.prototype, "getContentByIds").rejects(sourceError);

                try {
                    await ContentTridionAdapter.getTMContentByIds(
                        resortAreaCode, publicationType, chance.string(), [TridionFieldsMockUtility.contentId()], chance.bool()
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                connectorStub.restore();
            });

            it("should throw the same error as the connector", function() {
                expect(errorResponse).to.equal(sourceError);
            });
        });
    });

    describe("[Method] getPublication", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getPublicationIdGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Publication Mapping Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;
            let connectorResult: ConnectorResponseModel<TridionPublicationMappingGraphQlResponseModel>;

            let result: TridionPublicationMappingResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionPublicationMappingMockUtility.tridionPublicationMappingGraphQlResponseModel()
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getPublication(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let siteUrl: string;
            let namespaceId: number;

            let result: TridionPublicationMappingResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getPublication(
                        resortAreaCode,
                        siteUrl,
                        namespaceId,
                        "web"
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getContentByIdsGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getContentByIdsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Retutn content data for valid ids and publication id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let ids: string[];
            let siteUrl: string;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<Record<string, unknown>>;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                ids = [TridionFieldsMockUtility.contentId()];
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;
                publicationId = 5;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationsQueryResponseModel()
                    })
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getContentByIdsGraphQl(
                        resortAreaCode,
                        ids,
                        siteUrl,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let ids: string[];
            let siteUrl: string;
            let namespaceId: number;
            let publicationId: number;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                ids = [TridionFieldsMockUtility.contentId()];
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;
                publicationId = 5;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getContentByIdsGraphQl(
                        resortAreaCode,
                        ids,
                        siteUrl,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getDynamicComponentLinks", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getDynamicComponentLinkGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Dynamic Component Link Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let tcmIds: number[];
            let connectorResult: ConnectorResponseModel<TridionComponentLinkGraphQlResponseModel>;

            let result: TridionComponentLinkQueryResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                tcmIds = [1234, 5678];

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionComponentLinkMockUtility.tridionComponentLinkQueryResponseModel()
                    }
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getDynamicComponentLinks(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        tcmIds,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let tcmIds: number[];

            let result: TridionComponentLinkQueryResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                tcmIds = [1234];

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentLinks(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        tcmIds,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getComponentPresentationGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getComponentPresentationGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Component Presentation Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let componentId: number;
            let templateId: number;
            let connectorResult: ConnectorResponseModel<Record<string, unknown>>;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                componentId = 27805;
                templateId = 27641;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationQueryResponseModel({
                            componentPresentation: {
                                rawContent: {
                                    data: { Component: { Id: "tcm:58-27805-16" } }
                                }
                            }
                        })
                    })
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getComponentPresentationGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        componentId,
                        templateId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should call Tridion with exact component-presentation ids", function() {
                expect(connectorStub.calledOnceWithExactly(namespaceId, publicationId, componentId, templateId)).to.equal(true);
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let componentId: number;
            let templateId: number;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                componentId = 27805;
                templateId = 27641;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getComponentPresentationGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        componentId,
                        templateId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getContentByTypes", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getContentByTypes");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] ExtendCl Is Undefined", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let publicationType: PublicationTypeEnum;
            let language: string;
            let types: string[];
            let extendCl: boolean | undefined;
            let connectorResult: ConnectorResponseModel<TridionContentResponseModel[]>;

            let result: TridionContentResponseModel[];
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                publicationType = PublicationTypeEnum.web;
                language = "en/US";
                types = [TridionFieldsMockUtility.type()];

                connectorResult = ConnectorMockUtility.connectorResponseModel({ data: [TridionContentMockUtility.tridionContentResponseModel()] });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getContentByTypes(
                        resortAreaCode,
                        publicationType,
                        language,
                        types,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
                expect(result).to.have.lengthOf(1);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let publicationType: PublicationTypeEnum;
            let language: string;
            let types: string[];
            let extendCl: boolean | undefined;

            let result: TridionContentResponseModel[];
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                publicationType = PublicationTypeEnum.web;
                language = "en/US";
                types = [TridionFieldsMockUtility.type()];

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getContentByTypes(
                        resortAreaCode,
                        publicationType,
                        language,
                        types,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getResourcesPage", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getPageGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] rawContent.data Is An Object", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let pageUrl: string;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 2;
                pageUrl = "/uor/en/us/system/resources.html";

                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: {
                                rawContent: {
                                    data: { ComponentPresentations: [{ Component: { Id: "tcm:58-1", Fields: {} } }] }
                                }
                            }
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getResourcesPage(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return a transformed page model", function() {
                expect(result).to.be.instanceof(TridionPageLogicModel);
                expect(result).to.have.nested.property("componentPresentations[0].component.id", "tcm:58-1");
            });

            it("should call the connector with isPageId false", function() {
                expect(connectorStub.firstCall.args).to.deep.equal([namespaceId, publicationId, pageUrl, false]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] rawContent.data Is A JSON String", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let pageUrl: string;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 2;
                pageUrl = "/uor/en/us/system/resources.html";

                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: {
                                rawContent: {
                                    data: JSON.stringify({
                                        ComponentPresentations: [{ Component: { Id: "tcm:58-1", Fields: {} } }]
                                    })
                                }
                            }
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getResourcesPage(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return a transformed page model", function() {
                expect(result).to.be.instanceof(TridionPageLogicModel);
                expect(result).to.have.nested.property("componentPresentations[0].component.id", "tcm:58-1");
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Missing rawContent", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let pageUrl: string;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 2;
                pageUrl = "/uor/en/us/system/resources.html";

                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: {}
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getResourcesPage(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return undefined", function() {
                expect(result).to.not.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let pageUrl: string;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 2;
                pageUrl = "/uor/en/us/system/resources.html";

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getResourcesPage(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });

        context("[Failure] rawContent.data Omits Required Page Structure", function() {
            let errorResponse: unknown;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: { rawContent: { data: {} } }
                        })
                    }
                }));

                try {
                    await ContentTridionAdapter.getResourcesPage(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        2,
                        "/uor/en/us/system/resources.html",
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should surface the mapped transformation failure", function() {
                expect(errorResponse).to.exist;
            });
        });
    });

    describe("[Method] getDynamicComponentPresentation", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getComponentPresentationGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] rawContent.data Is An Object", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let componentId: number;
            let templateId: number;

            let result: unknown;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 58;
                componentId = 27805;
                templateId = 27641;

                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationQueryResponseModel({
                            componentPresentation: { rawContent: { data: { Component: { Id: "tcm:58-27805", Fields: {} } } } }
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentPresentation(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        componentId,
                        templateId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return a transformed component presentation model", function() {
                expect(result).to.be.instanceof(TridionComponentPresentationLogicModel);
                expect(result).to.have.nested.property("component.id", "tcm:58-27805");
            });

            it("should call the connector with the component and template ids", function() {
                expect(connectorStub.firstCall.args).to.deep.equal([namespaceId, publicationId, componentId, templateId]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] rawContent.data Is A JSON String", function() {
            let result: unknown;
            let errorResponse: any;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationQueryResponseModel({
                            componentPresentation: {
                                rawContent: { data: JSON.stringify({ Component: { Id: "tcm:58-27805", Fields: {} } }) }
                            }
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentPresentation(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        27805,
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return a transformed component presentation model", function() {
                expect(result).to.be.instanceof(TridionComponentPresentationLogicModel);
                expect(result).to.have.nested.property("component.id", "tcm:58-27805");
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Missing rawContent", function() {
            let result: unknown;
            let errorResponse: any;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationQueryResponseModel({
                            componentPresentation: {}
                        })
                    }
                }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentPresentation(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        27805,
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return undefined", function() {
                expect(result).to.not.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let result: unknown;
            let errorResponse: any;

            before(async function() {
                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentPresentation(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        27805,
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });

        context("[Failure] rawContent.data Omits Required Presentation Structure", function() {
            let errorResponse: unknown;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationQueryResponseModel({
                            componentPresentation: { rawContent: { data: {} } }
                        })
                    }
                }));

                try {
                    await ContentTridionAdapter.getDynamicComponentPresentation(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        27805,
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should surface the mapped transformation failure", function() {
                expect(errorResponse).to.exist;
            });
        });
    });

    describe("[Method] getContentBySchemaGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getComponentPresentationsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] One Schema Title Is Provided", function() {
            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationsQueryResponseModel()
                    })
                }));

                try {
                    result = await ContentTridionAdapter.getContentBySchemaGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        ["Attraction"],
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the component presentation connection", function() {
                expect(result).to.exist;
            });

            it("should call the connector with a schema filter", function() {
                expect(connectorStub.firstCall.args).to.deep.equal([
                    1,
                    58,
                    { schema: { title: "Attraction" } }
                ]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Success] Multiple Schema Titles Are Provided", function() {
            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationsQueryResponseModel()
                    })
                }));

                try {
                    result = await ContentTridionAdapter.getContentBySchemaGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        ["Attraction", "Dining"],
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the component presentation connection", function() {
                expect(result).to.exist;
            });

            it("should call the connector with an or filter", function() {
                expect(connectorStub.firstCall.args).to.deep.equal([
                    1,
                    58,
                    {
                        or: [
                            { schema: { title: "Attraction" } },
                            { schema: { title: "Dining" } }
                        ]
                    }
                ]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let errorResponse: any;

            before(async function() {
                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    await ContentTridionAdapter.getContentBySchemaGraphQl(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        ["Attraction"],
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getDynamicComponentPresentations", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getDynamicComponentPresentationGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns dynamic component presentations", function() {
            let result: unknown;
            let errorResponse: unknown;
            let publicationId: number;

            before(async function() {
                publicationId = TridionFieldsMockUtility.publicationId();
                connectorStub.resolves(ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: {
                            component27805: {
                                rawContent: {
                                    data: { Component: { Id: "tcm:58-27805-16" } }
                                }
                            }
                        }
                    })
                }));

                try {
                    result = await ContentTridionAdapter.getDynamicComponentPresentations(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        publicationId,
                        [27805],
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the dynamic component presentation response", function() {
                expect(result).to.exist;
            });

            it("should call the connector with the expected arguments", function() {
                expect(connectorStub.firstCall.args).to.deep.equal([
                    1,
                    publicationId,
                    [27805],
                    27641
                ]);
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector throws an error", function() {
            let errorResponse: unknown;

            before(async function() {
                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    await ContentTridionAdapter.getDynamicComponentPresentations(
                        ContentResortAreaCodeEnum.UOR,
                        1,
                        58,
                        [27805],
                        27641,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getContentLabels", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getContentLabels");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] ExtendCl Is Undefined", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let language: string;
            let type: string;
            let extendCl: boolean | undefined;
            let connectorResult: ConnectorResponseModel<TridionContentLabelResponseModel>;

            let result: TridionContentLabelResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                language = "en/US";
                type = TridionFieldsMockUtility.type();

                connectorResult = ConnectorMockUtility.connectorResponseModel({ data: TridionContentLabelMockUtility.tridionContentLabellResponseModel() });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getContentLabels(
                        resortAreaCode,
                        language,
                        type,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let language: string;
            let type: string;
            let extendCl: boolean | undefined;

            let result: TridionContentLabelResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                language = "en/US";
                type = TridionFieldsMockUtility.type();

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getContentLabels(
                        resortAreaCode,
                        language,
                        type,
                        extendCl
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getContentLabelsGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getContentLabelsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] With valid content labels id and publication id", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let siteUrl: string;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<Record<string, unknown>>;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = TridionFieldsMockUtility.contentId();
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;
                publicationId = 5;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionComponentPresentationsMockUtility.tridionComponentPresentationsQueryResponseModel()
                    })
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getContentLabelsGraphQl(
                        resortAreaCode,
                        contentLabelsId,
                        siteUrl,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let contentLabelsId: string;
            let siteUrl: string;
            let namespaceId: number;
            let publicationId: number;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                contentLabelsId = TridionFieldsMockUtility.contentId();
                siteUrl = "https://www.universalorlando.com";
                namespaceId = 1;
                publicationId = 5;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getContentLabelsGraphQl(
                        resortAreaCode,
                        contentLabelsId,
                        siteUrl,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getPage", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getPage");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Sanity Test", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let language: string;
            let id: string;
            let connectorResult: ConnectorResponseModel<TridionPageResponseModel>;

            let result: TridionPageResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                language = "en/US";
                id = TridionFieldsMockUtility.id();

                connectorResult = ConnectorMockUtility.connectorResponseModel({ data: TridionPageMockUtility.tridionPageResponseModel() });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getPage(
                        resortAreaCode,
                        language,
                        id
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let language: string;
            let id: string;

            let result: TridionPageResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                language = "en/US";
                id = TridionFieldsMockUtility.id();

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getPage(
                        resortAreaCode,
                        language,
                        id
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getPageGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getPageGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Gets Page GraphQL By Page URL", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let pageUrl: string;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<Record<string, unknown>>;

            let result: TridionPageNodeResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                pageUrl = "https://www.universalorlando.com/uor/en/us/test-page";
                namespaceId = TridionFieldsMockUtility.itemId();
                publicationId = TridionFieldsMockUtility.publicationId();

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: {
                                rawContent: {
                                    data: {}
                                }
                            }
                        })
                    })
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getPageGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        false,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should call Tridion with page URL mode", function() {
                expect(connectorStub.calledOnceWithExactly(namespaceId, publicationId, pageUrl, false)).to.equal(true);
            });
        });

        context("[Success] Gets Page GraphQL By Page ID", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let pageId: number;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<Record<string, unknown>>;

            let result: TridionPageNodeResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                pageId = 23867;
                namespaceId = TridionFieldsMockUtility.itemId();
                publicationId = TridionFieldsMockUtility.publicationId();

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: TridionGraphQlMockUtility.tridionGraphQlResponse({
                        data: TridionPagesMockUtility.tridionPageQueryResponseModel({
                            page: {
                                rawContent: {
                                    data: {}
                                }
                            }
                        })
                    })
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getPageGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageId,
                        true,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });

            it("should call Tridion with page ID mode", function() {
                expect(connectorStub.calledOnceWithExactly(namespaceId, publicationId, pageId, true)).to.equal(true);
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let pageUrl: string;
            let namespaceId: number;
            let publicationId: number;

            let result: TridionPageNodeResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                pageUrl = "https://www.universalorlando.com/uor/en/us/test-page";
                namespaceId = TridionFieldsMockUtility.itemId();
                publicationId = TridionFieldsMockUtility.publicationId();

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getPageGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        pageUrl,
                        false,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getDynamicCategoriesGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getDynamicCategoriesGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Dynamic Categories Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let categoryIds: number[];
            let connectorResult: ConnectorResponseModel<TridionDynamicCategoriesGraphQlResponseModel>;

            let result: TridionDynamicCategoriesQueryResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                categoryIds = [1234, 5678];

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: {
                        data: TridionDynamicCategoriesMockUtility.tridionDynamicCategoriesQueryResponseModel()

                    }
                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getDynamicCategoriesGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        categoryIds,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let categoryIds: number[];

            let result: TridionDynamicCategoriesQueryResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;
                categoryIds = [1234];

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getDynamicCategoriesGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        categoryIds,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getComponentPresentationsGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getComponentPresentationsGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Component Presentations Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<TridionComponentPresentationsGraphQlResponseModel>;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: { data: TridionComponentPresentationsMockUtility.tridionComponentPresentationsQueryResponseModel() }

                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getComponentPresentationsGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        { customMeta: { key: "contentType", value: "game" } },
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;

            let result: TridionComponentPresentationConnectionResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getComponentPresentationsGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        { customMeta: { key: "contentType", value: "GaMeS" } },
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });

    describe("[Method] getCategoriesGraphQl", function() {
        let connectorStub: SinonStub;

        before(function() {
            connectorStub = sinon.stub(TridionConnector.prototype, "getCategoriesGraphQl");
        });

        after(function() {
            sinon.restore();
        });

        context("[Success] Returns Categories Data", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;
            let connectorResult: ConnectorResponseModel<TridionCategoriesGraphQlResponseModel>;

            let result: TridionCategoriesConnectionGraphQlResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;

                connectorResult = ConnectorMockUtility.connectorResponseModel({
                    data: { data: TridionCategoriesMockUtility.tridionCategoriesQueryResponseModel() }

                });
                connectorStub.resolves(connectorResult);

                try {
                    result = await ContentTridionAdapter.getCategoriesGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.web
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should return the expected result", function() {
                expect(result).to.exist;
            });

            it("should not have thrown an error", function() {
                expect(errorResponse).to.not.exist;
            });
        });

        context("[Failure] Connector Throws An Error", function() {
            let resortAreaCode: ContentResortAreaCodeEnum;
            let namespaceId: number;
            let publicationId: number;

            let result: TridionCategoriesConnectionGraphQlResponseModel;
            let errorResponse: any;

            before(async function() {
                resortAreaCode = ContentResortAreaCodeEnum.UOR;
                namespaceId = 1;
                publicationId = 5;

                connectorStub.throws(new UnknownHttpError({ message: "test error" }));

                try {
                    result = await ContentTridionAdapter.getCategoriesGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        PublicationTypeEnum.mobile
                    );
                } catch (error) {
                    errorResponse = error;
                }
            });

            after(function() {
                sinon.reset();
            });

            it("should not return a result", function() {
                expect(result).to.not.exist;
            });

            it("should have thrown an error", function() {
                expect(errorResponse).to.exist;
                expect(errorResponse).to.be.instanceof(UnknownHttpError);
            });
        });
    });
});
