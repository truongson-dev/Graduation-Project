<?php

namespace App\Support\Scramble;

use Dedoc\Scramble\Infer\Extensions\Event\MethodCallEvent;
use Dedoc\Scramble\Infer\Extensions\MethodReturnTypeExtension;
use Dedoc\Scramble\Support\PhpDoc;
use Dedoc\Scramble\Support\Type\ArrayItemType_;
use Dedoc\Scramble\Support\Type\ArrayType;
use Dedoc\Scramble\Support\Type\BooleanType;
use Dedoc\Scramble\Support\Type\Generic;
use Dedoc\Scramble\Support\Type\IntegerRangeType;
use Dedoc\Scramble\Support\Type\KeyedArrayType;
use Dedoc\Scramble\Support\Type\MixedType;
use Dedoc\Scramble\Support\Type\NullType;
use Dedoc\Scramble\Support\Type\ObjectType;
use Dedoc\Scramble\Support\Type\StringType;
use Dedoc\Scramble\Support\Type\Type;
use Dedoc\Scramble\Support\Type\Union;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Restore Scramble's typed LengthAwarePaginator::toArray() shape when lazy AST loading
 * overrides AfterLengthAwarePaginatorDefinitionCreatedExtension's ShallowFunctionDefinition.
 */
class LengthAwarePaginatorToArrayExtension implements MethodReturnTypeExtension
{
    public function shouldHandle(ObjectType $type): bool
    {
        return $type->isInstanceOf(LengthAwarePaginator::class);
    }

    public function getMethodReturnType(MethodCallEvent $event): ?Type
    {
        if ($event->name !== 'toArray') {
            return null;
        }

        $instance = $event->getInstance();
        $itemType = $instance instanceof Generic
            ? ($instance->templateTypes[1] ?? $instance->templateTypes[0] ?? new MixedType)
            : new MixedType;

        $linkObject = new KeyedArrayType([
            new ArrayItemType_('url', new Union([new StringType, new NullType])),
            new ArrayItemType_('label', new StringType),
            new ArrayItemType_('active', new BooleanType),
        ]);

        return new KeyedArrayType([
            new ArrayItemType_('current_page', new IntegerRangeType(min: 1)),
            new ArrayItemType_('data', new ArrayType($itemType)),
            new ArrayItemType_('first_page_url', new Union([new StringType, new NullType])),
            new ArrayItemType_('from', new Union([new IntegerRangeType(min: 1), new NullType])),
            new ArrayItemType_('last_page_url', new Union([new StringType, new NullType])),
            new ArrayItemType_('last_page', new IntegerRangeType(min: 1)),
            tap(new ArrayItemType_('links', new ArrayType($linkObject)), static function (ArrayItemType_ $t): void {
                $t->setAttribute('docNode', PhpDoc::parse('/** Generated paginator links. */'));
            }),
            new ArrayItemType_('next_page_url', new Union([new StringType, new NullType])),
            tap(new ArrayItemType_('path', new Union([new StringType, new NullType])), static function (ArrayItemType_ $t): void {
                $t->setAttribute('docNode', PhpDoc::parse('/** Base path for paginator generated URLs. */'));
            }),
            tap(new ArrayItemType_('per_page', new IntegerRangeType(min: 0)), static function (ArrayItemType_ $t): void {
                $t->setAttribute('docNode', PhpDoc::parse('/** Number of items shown per page. */'));
            }),
            new ArrayItemType_('prev_page_url', new Union([new StringType, new NullType])),
            tap(new ArrayItemType_('to', new Union([new IntegerRangeType(min: 1), new NullType])), static function (ArrayItemType_ $t): void {
                $t->setAttribute('docNode', PhpDoc::parse('/** Number of the last item in the slice. */'));
            }),
            tap(new ArrayItemType_('total', new IntegerRangeType(min: 0)), static function (ArrayItemType_ $t): void {
                $t->setAttribute('docNode', PhpDoc::parse('/** Total number of items being paginated. */'));
            }),
        ]);
    }
}
