import { THROW_ERROR, TransformNumber, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";

/**
 * A single extracted pageinfo resource, before linked components have been resolved to URLs.
 */
@Exclude()
export class PageInfoResourceEntryLogicModel {
    @Expose()
    @TransformString("key", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public key: string;

    /**
     * The literal resource value. Absent when the resource points at a linked component.
     */
    @Expose()
    @TransformString("value", undefined, [TransformGroupEnum.FROM_TRIDION])
    public value?: string;

    /**
     * The numeric item id of the linked component whose resolved URL becomes the value.
     */
    @Expose()
    @TransformNumber("linkedItemId", undefined, [TransformGroupEnum.FROM_TRIDION])
    public linkedItemId?: number;
}
