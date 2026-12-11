import {
    ANY_TYPE,
    THROW_ERROR,
    TransformDefault,
    TransformObject,
    TransformString
} from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

/**
 * Page object
 */
@Exclude()
export class PageLogicModel {
    /**
     * A business defined content key and value for that key.
     */
    @Expose()
    @TransformString("id", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public id: string;

    /**
     * The content management system schema used in the response.
     */
    @Expose()
    @TransformDefault("Pages", [TransformGroupEnum.FROM_TRIDION])
    public schema: string;

    /**
     * Returned data.
     */
    @Expose()
    @TransformObject("data", ANY_TYPE, THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public data: any;
}
