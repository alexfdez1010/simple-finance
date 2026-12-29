/**
 * Dialog for adding new products with tabbed Yahoo/Custom forms
 * @module components/products/add-product-dialog
 */

'use client';

import { Modal, Tabs } from '@heroui/react';
import { ChartLineUp, Pulse, Vault } from '@phosphor-icons/react';
import { YahooProductForm } from '@/components/products/yahoo-product-form';
import { CustomProductForm } from '@/components/products/custom-product-form';
import { ValuatedProductForm } from '@/components/products/valuated-product-form';

interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'yahoo' | 'custom' | 'valuated';
}

/**
 * Add product dialog with tabbed interface for Yahoo, custom and valuated products
 *
 * @param props - Dialog props with open state and tab selection
 * @returns Dialog element
 */
export function AddProductDialog({
  open,
  onOpenChange,
  defaultTab = 'yahoo',
}: AddProductDialogProps) {
  /** Closes after a confirmed save; the backdrop retains its exit lifecycle. */
  const handleSuccess = () => {
    onOpenChange(false);
  };

  return (
    <Modal>
      <Modal.Backdrop
        className="finance-dialog-backdrop"
        isOpen={open}
        onOpenChange={onOpenChange}
        variant="opaque"
      >
        <Modal.Container
          className="finance-dialog-motion"
          placement="center"
          scroll="inside"
          size="md"
        >
          <Modal.Dialog className="rounded-xl">
            <Modal.CloseTrigger aria-label="Close" />
            <Modal.Header className="pb-2">
              <Modal.Heading className="text-lg font-semibold tracking-tight">
                Add Product
              </Modal.Heading>
              <p className="max-w-md text-sm text-muted-foreground">
                Choose a market asset, fixed-rate investment, or valuated fund
              </p>
            </Modal.Header>
            <Modal.Body className="pt-2">
              <Tabs
                key={defaultTab}
                className="w-full"
                defaultSelectedKey={defaultTab}
              >
                <Tabs.List
                  aria-label="Product type"
                  className="w-full rounded-xl bg-default/70"
                >
                  <Tabs.Tab
                    id="yahoo"
                    className="flex-1 rounded-lg px-2 text-xs sm:text-sm"
                  >
                    <span className="flex items-center justify-center gap-2 whitespace-nowrap">
                      <ChartLineUp
                        aria-hidden
                        size={18}
                        weight="duotone"
                        className="shrink-0 max-[359px]:hidden"
                      />
                      Yahoo Finance
                    </span>
                    <Tabs.Indicator className="rounded-lg" />
                  </Tabs.Tab>
                  <Tabs.Tab
                    id="custom"
                    className="flex-1 rounded-lg px-2 text-xs sm:text-sm"
                  >
                    <span className="flex items-center justify-center gap-2 whitespace-nowrap">
                      <Vault
                        aria-hidden
                        size={18}
                        weight="duotone"
                        className="shrink-0 max-[359px]:hidden"
                      />
                      Custom
                    </span>
                    <Tabs.Indicator className="rounded-lg" />
                  </Tabs.Tab>
                  <Tabs.Tab
                    id="valuated"
                    className="flex-1 rounded-lg px-2 text-xs sm:text-sm"
                  >
                    <span className="flex items-center justify-center gap-2 whitespace-nowrap">
                      <Pulse
                        aria-hidden
                        size={18}
                        weight="duotone"
                        className="shrink-0 max-[359px]:hidden"
                      />
                      Valuated
                    </span>
                    <Tabs.Indicator className="rounded-lg" />
                  </Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel id="yahoo" className="px-0 pt-5">
                  <YahooProductForm onSuccess={handleSuccess} />
                </Tabs.Panel>
                <Tabs.Panel id="custom" className="px-0 pt-5">
                  <CustomProductForm onSuccess={handleSuccess} />
                </Tabs.Panel>
                <Tabs.Panel id="valuated" className="px-0 pt-5">
                  <ValuatedProductForm onSuccess={handleSuccess} />
                </Tabs.Panel>
              </Tabs>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
