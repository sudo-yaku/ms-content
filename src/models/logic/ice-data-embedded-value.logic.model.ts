import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLinkedComponentValueLogicModel } from "./ice-data-embedded-value-linked-component-value.logic.model";

@Exclude()
export class IceDataEmbeddedValueLogicModel {
    @Expose()
    public Name: string;

    @Expose()
    public Values: string[];

    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueLogicModel)
    public LinkedComponentValues: IceDataEmbeddedValueLinkedComponentValueLogicModel[];
}
