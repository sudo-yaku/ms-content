import { ANY_TYPE, THROW_ERROR, TransformObject, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { DateTime } from "luxon";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

/**
 * Content Labels
 */
@Exclude()
export class ContentLabelLogicModel {

    /**
     * A business defined content key and value for that key.
     */
    @Expose()
    @TransformString("id", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public id: string;

    /**
     * The last modified at datetime.
     */
    @Expose()
    @TransformString("LastPublishedAt", () => DateTime.utc().toISO(), [TransformGroupEnum.FROM_TRIDION])
    public lastModifiedAt: string;

    /**
     * Returned elements.
     */
    @Expose()
    @TransformObject("data", ANY_TYPE, {}, [TransformGroupEnum.FROM_TRIDION])
    public elements: any;

    /**
     * The language for the content labels.
     */
    @Exclude()
    public language?: string;

}
