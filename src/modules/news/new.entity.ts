import { Entity, Property, ManyToOne, ManyToMany, Collection, Rel } from '@mikro-orm/core';
import { BaseEntity } from '../../shared/db/BaseEntity';
import { Newcategory } from '../categories/category.entity';
import { Editorial } from '../editorials/editorial.entity';
import { Tag } from '../tags/tag.entity';

@Entity()
export class New extends BaseEntity {
  @Property({ nullable: false, unique: true })
  titulo!: string;

  @Property({ nullable: false })
  contenido!: string;

  @Property({ nullable: true })
  resumen?: string;

  @Property({ nullable: true })
  imagenUrl?: string;

  @Property({ nullable: false })
  fechaPublicacion!: Date;

  @Property({ nullable: false })
  fechaCreacion!: Date;

  @ManyToOne(() => Newcategory, { nullable: true })
  category!: Rel<Newcategory>;

  @ManyToOne(() => Editorial, { nullable: true })
  editorial!: Rel<Editorial>;

  @ManyToMany(() => Tag, (tag) => tag.news, { owner: true })
  tags = new Collection<Tag>(this);
}
