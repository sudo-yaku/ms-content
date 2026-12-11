import { ANY_TYPE, THROW_ERROR, TransformObject, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

@Exclude()
export class ContentLogicModel {
    /**
     * A business defined content key and value for that key.
     */
    @Expose()
    @TransformString("contentId", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public id: string;

    /**
     * The content management system schema used in the response.
     */
    @Expose()
    @TransformString("schemaRootName", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public schema: string;

    /**
     * The data.
     */
    @Expose()
    @TransformObject("data", ANY_TYPE, THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public data: any;

    /**
     * The language for the content
     */
    @Exclude()
    public language?: string;
}
