import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { THROW_ERROR, TransformEnumeration, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

@Exclude()
export class ResortAreaCodeConfigLogicModel {
    @Expose()
    @TransformEnumeration("resortAreaCode", ContentResortAreaCodeEnum, THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public resortAreaCode: ContentResortAreaCodeEnum;

    @Expose()
    @TransformString("defaultLanguage", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public defaultLanguage: string;

    @Expose()
    @TransformString("hostname", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public tridionServer: string;

    @Expose()
    @TransformString("mobileHostname", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public mobileTridionServer: string;

    @Expose()
    @TransformString("webDomain", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public webDomain: string;

    @Expose()
    @TransformString("mobileMultimediaUrl", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public mobileMultimediaUrl: string;

    @Expose()
    @TransformString("graphQlEndpoint", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public graphQlEndpoint: string;

    @Expose()
    @TransformString("graphQlMediaUrl", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public graphQlMediaUrl: string;

    @Expose()
    @TransformString("graphQlMobilePath", THROW_ERROR, [TransformGroupEnum.FROM_ENV])
    public graphQlMobilePath: string;
}
