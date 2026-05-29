import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { ShoppingListClient } from '@/features/meals/components/shopping-list-client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CustomIcons } from '@/components/custom-icons';

export const metadata: Metadata = {
  title: 'Shopping List — FitLife AI',
  description: 'Your weekly AI-consolidated grocery list of ingredients and quantities'
};

export default async function ShoppingListPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const currentPlan = await prisma.mealPlan.findFirst({
    where: {
      userId: session.user.id,
      status: { not: 'ARCHIVED' }
    },
    orderBy: { createdAt: 'desc' }
  });

  const rawList = currentPlan?.shoppingList;
  const shoppingItems = Array.isArray(rawList) ? (rawList as string[]) : [];

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Shopping List</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            AI-consolidated grocery list based on your active meal plan
          </p>
        </div>

        {shoppingItems.length > 0 ? (
          <ShoppingListClient
            initialItems={shoppingItems}
            weekNumber={currentPlan?.weekNumber ?? 1}
          />
        ) : (
          <Card className='border-dashed bg-card/50'>
            <CardContent className='flex flex-col items-center py-16 text-center gap-5'>
              <CustomIcons.Cart size={64} className='text-muted-foreground' />
              <div>
                <h2 className='text-xl font-bold'>No Shopping List Yet</h2>
                <p className='text-muted-foreground text-sm mt-2 max-w-sm mx-auto'>
                  Consolidated grocery lists are automatically generated when you create a weekly
                  meal plan. Create your meal plan first to populate this page.
                </p>
              </div>
              <Link href='/dashboard/meals'>
                <Button className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white rounded-xl px-6'>
                  ⚡ Generate Meal Plan
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
